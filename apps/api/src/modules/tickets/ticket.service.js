const pool = require('../../config/db');
const withTransaction = require('../../utils/withTransaction');
const AppError = require('../../utils/AppError');
const notificationService = require('../notifications/notification.service');
const groupService = require('../groups/group.service');
const { ALLOWED_TRANSITIONS, SLA_HOURS } = require('./ticket.constants');


const TICKET_SELECT = `
  SELECT t.*, c.name AS category_name,
         cp.name AS category_parent_name,
         au.full_name AS assigned_name,
         gg.name AS group_name,
         cu.full_name AS created_by_name,
         cu.avatar_url AS created_by_avatar,
         (SELECT rr.created_at
          FROM ticket_reopen_requests rr
          WHERE rr.ticket_id = t.id AND rr.status = 'pending'
          ORDER BY rr.id DESC LIMIT 1) AS reopen_requested_at,
         (SELECT rr.requested_by
          FROM ticket_reopen_requests rr
          WHERE rr.ticket_id = t.id AND rr.status = 'pending'
          ORDER BY rr.id DESC LIMIT 1) AS reopen_requested_by,
         (SELECT ru.full_name
          FROM ticket_reopen_requests rr
          JOIN users ru ON ru.id = rr.requested_by
          WHERE rr.ticket_id = t.id AND rr.status = 'pending'
          ORDER BY rr.id DESC LIMIT 1) AS reopen_requested_name
  FROM tickets t
  LEFT JOIN categories c ON c.id = t.category_id
  LEFT JOIN categories cp ON cp.id = c.parent_id
  LEFT JOIN users au ON au.id = t.assigned_to
  LEFT JOIN groups gg ON gg.id = t.group_id
  LEFT JOIN users cu ON cu.id = t.created_by
`;

async function create({
  subject,
  description,
  priority,
  status = 'pending',
  assignedTo = null,
  groupId = null,
  categoryId = null,
  createdBy,
  actorId,
}) {
  const actor = actorId == null ? createdBy : actorId;

  const ticket = await withTransaction(async (client) => {
    const dueAt = new Date(Date.now() + SLA_HOURS[priority] * 3600000);
    const finishedAt = new Date();
    const resolvedAt = status === 'resolved' || status === 'closed' ? finishedAt : null;
    const closedAt = status === 'closed' ? finishedAt : null;

    const { rows } = await client.query(
      `INSERT INTO tickets
         (subject, description, priority, status, assigned_to, group_id, category_id, created_by, due_at, resolved_at, closed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [subject, description, priority, status, assignedTo, groupId, categoryId, createdBy, dueAt, resolvedAt, closedAt]
    );
    const createdTicket = rows[0];

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, to_status)
       VALUES ($1, $2, 'created', $3)`,
      [createdTicket.id, actor, createdTicket.status]
    );

    return createdTicket;
  });

  await notificationService.notifyAdmins(actor, {
    type: 'ticket_created',
    ticketId: ticket.id,
    message: `New ticket #${ticket.id}: ${ticket.subject}`,
  });

  if (createdBy !== actor) {
    await notificationService.createMany([createdBy], {
      type: 'ticket_created',
      ticketId: ticket.id,
      message: `A ticket was created on your behalf: #${ticket.id} ${ticket.subject}`,
    });
  }

  if (assignedTo && assignedTo !== actor) {
    await notificationService.createMany([assignedTo], {
      type: 'assigned',
      ticketId: ticket.id,
      message: `Ticket #${ticket.id} was assigned to you: ${ticket.subject}`,
    });
  }

  return await findById(ticket.id);
}

async function findById(id) {
  const { rows } = await pool.query(
    `${TICKET_SELECT} WHERE t.id = $1`,
    [id]
  );
  return rows[0] || null;
}

async function findAll() {
  const { rows } = await pool.query(
    `${TICKET_SELECT} ORDER BY t.created_at DESC`
  );
  return rows;
}

async function findAllByUser(userId) {
  const { rows } = await pool.query(
    `${TICKET_SELECT} WHERE t.created_by = $1 ORDER BY t.created_at DESC`,
    [userId]
  );
  return rows;
}

async function findAllForTechnician(userId) {
  const { rows } = await pool.query(
    `${TICKET_SELECT}
     WHERE t.assigned_to = $1
        OR t.created_by = $1
        OR (t.group_id IN (SELECT group_id FROM group_members WHERE user_id = $1)
            AND t.assigned_to IS NULL)
     ORDER BY t.created_at DESC`,
    [userId]
  );
  return rows;
}

async function wasAssignedBeforeDue(client, ticketId, dueAt) {
  const { rows } = await client.query(
    `SELECT created_at
     FROM ticket_history
     WHERE ticket_id = $1 AND action = 'assigned'
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    [ticketId]
  );
  if (!rows[0]) return true;
  return new Date(rows[0].created_at).getTime() <= new Date(dueAt).getTime();
}

async function recordDeadlineMiss(client, ticket, agentId, actorId) {
  if (!agentId || !ticket.due_at) return false;
  if (new Date(ticket.due_at).getTime() >= Date.now()) return false;
  if (!(await wasAssignedBeforeDue(client, ticket.id, ticket.due_at))) return false;

  const inserted = await client.query(
    `INSERT INTO agent_deadline_misses (ticket_id, agent_id, due_at)
     VALUES ($1, $2, $3)
     ON CONFLICT (ticket_id, agent_id, due_at) DO NOTHING
     RETURNING id`,
    [ticket.id, agentId, ticket.due_at]
  );
  if (!inserted.rows[0]) return false;

  const agentResult = await client.query(
    'SELECT full_name FROM users WHERE id = $1',
    [agentId]
  );
  const agentName = agentResult.rows[0]?.full_name || 'Agent';
  await client.query(
    `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
     VALUES ($1, $2, 'deadline_missed', $3)`,
    [ticket.id, actorId, `${agentName} missed the deadline`]
  );
  return true;
}

async function updateStatus({ ticketId, actorId, actorRole, status, note }) {
  const ticket = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const current = rows[0];

    if (!current) {
      throw new AppError(404, 'Ticket not found');
    }

    if (current.status === status) {
      throw new AppError(400, `Ticket is already "${status}"`);
    }


    if (actorRole !== 'admin') {
      if (status === 'closed') {
        throw new AppError(403, 'Only admins can close tickets');
      }

      const allowed = ALLOWED_TRANSITIONS[current.status] || [];
      if (!allowed.includes(status)) {
        throw new AppError(
          400,
          `Cannot change status from "${current.status}" to "${status}"`
        );
      }
    }

    if (current.assigned_to) {
      await recordDeadlineMiss(client, current, current.assigned_to, actorId);
    }

    const finishedAt = new Date();
    const isReopen = status === 'pending' || status === 'in_progress';
    const resolvedAt = status === 'resolved' ? finishedAt : isReopen ? null : current.resolved_at;
    const closedAt = status === 'closed' ? finishedAt : isReopen ? null : current.closed_at;

    const { rows: updatedRows } = await client.query(
      `UPDATE tickets
       SET status      = $1,
           resolved_at = $3,
           closed_at   = $4,
           updated_at  = now()
       WHERE id = $2
       RETURNING *`,
      [status, ticketId, resolvedAt, closedAt]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, from_status, to_status, note)
       VALUES ($1, $2, 'status_changed', $3, $4, $5)`,
      [ticketId, actorId, current.status, status, note || null]
    );

    return updatedRows[0];
  });

  const updated = await findById(ticket.id);

  if (updated.created_by !== actorId) {
    await notificationService.createMany([updated.created_by], {
      type: 'status_changed',
      ticketId: updated.id,
      message: `Ticket #${updated.id} status changed to ${status}`,
    });
  }

  return updated;
}

async function notifyDueSoonTickets({ ticketId = null } = {}) {
  const params = [];
  let filter = '';
  if (ticketId != null) {
    params.push(ticketId);
    filter = ` AND id = $${params.length}`;
  }

  const { rows } = await pool.query(
    `SELECT id, subject, assigned_to
     FROM tickets
     WHERE status IN ('pending', 'in_progress')
       AND due_at IS NOT NULL
       AND due_at > now()
       AND due_at <= now() + interval '5 minutes'
       AND NOT EXISTS (
         SELECT 1 FROM notifications n
         WHERE n.ticket_id = tickets.id AND n.type = 'due_soon'
       )${filter}
     ORDER BY due_at ASC`,
    params
  );

  const notified = [];
  for (const ticket of rows) {
    if (ticket.assigned_to) {
      await notificationService.createMany([ticket.assigned_to], {
        type: 'due_soon',
        ticketId: ticket.id,
        message: `Ticket #${ticket.id} is due in 5 minutes: ${ticket.subject}`,
      });
    }
    await notificationService.notifyAdmins(null, {
      type: 'due_soon',
      ticketId: ticket.id,
      message: `Ticket #${ticket.id} is due in 5 minutes: ${ticket.subject}`,
    });
    notified.push({ id: ticket.id, subject: ticket.subject });
  }

  return notified;
}

async function escalateOverdueTickets({ actorId = null, excludeDemo = false } = {}) {
  const escalated = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE tickets
       SET escalated_at = now(), updated_at = now()
       WHERE id IN (
         SELECT id
         FROM tickets
         WHERE status IN ('pending', 'in_progress')
           AND due_at IS NOT NULL
           AND due_at < now()
           AND escalated_at IS NULL
           AND ($1::boolean = FALSE OR subject NOT ILIKE 'Overdue demo %')
         ORDER BY due_at ASC
         FOR UPDATE SKIP LOCKED
       )
       RETURNING id, subject, assigned_to, group_id, created_by, priority, due_at`,
      [excludeDemo]
    );

    const settingResult = await client.query(
      "SELECT value FROM settings WHERE key = 'default_max_open_tickets' LIMIT 1"
    );
    const defaultCapacity =
      settingResult.rows[0] && /^\d+$/.test(settingResult.rows[0].value || '')
        ? Number(settingResult.rows[0].value)
        : 5;

    for (const ticket of rows) {
      await recordDeadlineMiss(client, ticket, ticket.assigned_to, actorId);
      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
         VALUES ($1, $2, 'escalated', $3)`,
        [
          ticket.id,
          actorId,
          `Overdue since ${new Date(ticket.due_at).toISOString()} — escalated to the support lead`,
        ]
      );

      ticket.reassigned = false;
      ticket.old_assignee = null;
      ticket.new_assignee = null;

      if (!ticket.assigned_to) continue;

      const oldAgentResult = await client.query(
        'SELECT id, full_name, email FROM users WHERE id = $1',
        [ticket.assigned_to]
      );
      const oldAgent = oldAgentResult.rows[0] || null;
      ticket.old_assignee = oldAgent;

      if (!ticket.group_id) continue;

      const groupResult = await client.query(
        'SELECT id, assignment_mode FROM groups WHERE id = $1',
        [ticket.group_id]
      );
      const group = groupResult.rows[0];
      if (!group || group.assignment_mode === 'manual') continue;

      const candidateResult = await client.query(
        `SELECT u.id, u.full_name, u.email, u.max_open_tickets, u.last_assigned_at,
                (SELECT count(*)::int
                 FROM tickets t
                 WHERE t.assigned_to = u.id
                   AND t.status IN ('pending', 'in_progress')) AS open_tickets
         FROM group_members gm
         JOIN users u ON u.id = gm.user_id
         WHERE gm.group_id = $1
           AND u.role = 'technician'
           AND u.is_active = TRUE
           AND u.id <> $2
         ORDER BY open_tickets ASC, u.last_assigned_at ASC NULLS FIRST, u.id ASC`,
        [ticket.group_id, ticket.assigned_to]
      );

      const replacement = candidateResult.rows.find((candidate) => {
        const capacity =
          candidate.max_open_tickets == null
            ? defaultCapacity
            : Number(candidate.max_open_tickets);
        return capacity > 0 && candidate.open_tickets < capacity;
      });

      if (!replacement) continue;

      await client.query(
        'UPDATE tickets SET assigned_to = $2, updated_at = now() WHERE id = $1',
        [ticket.id, replacement.id]
      );
      await client.query(
        'UPDATE users SET last_assigned_at = now() WHERE id = $1',
        [replacement.id]
      );
      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
         VALUES ($1, $2, 'unassigned', $3)`,
        [
          ticket.id,
          actorId,
          `${oldAgent?.full_name || 'Previous agent'} did not complete this ticket (reassigned) — overdue`,
        ]
      );
      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
         VALUES ($1, $2, 'assigned', $3)`,
        [
          ticket.id,
          actorId,
          `auto-reassigned from ${oldAgent?.full_name || 'previous agent'} to ${replacement.full_name} after SLA overdue`,
        ]
      );

      ticket.assigned_to = replacement.id;
      ticket.new_assignee = replacement;
      ticket.reassigned = true;
    }

    return rows;
  });

  for (const ticket of escalated) {
    if (ticket.reassigned && ticket.old_assignee && ticket.new_assignee) {
      await notificationService.createMany([ticket.old_assignee.id], {
        type: 'reassigned',
        ticketId: ticket.id,
        message: `Ticket #${ticket.id} was reassigned because it became overdue: ${ticket.subject}`,
      });
      await notificationService.createMany([ticket.new_assignee.id], {
        type: 'assigned',
        ticketId: ticket.id,
        message: `Ticket #${ticket.id} was assigned to you after the previous agent missed the deadline: ${ticket.subject}`,
      });
    } else if (ticket.assigned_to) {
      await notificationService.createMany([ticket.assigned_to], {
        type: 'escalated',
        ticketId: ticket.id,
        message: `Ticket #${ticket.id} is overdue and has been escalated: ${ticket.subject}`,
      });
    }

    const overdueNotice = await pool.query(
      "SELECT 1 FROM notifications WHERE ticket_id = $1 AND type = 'overdue' LIMIT 1",
      [ticket.id]
    );
    if (!overdueNotice.rows.length) {
      const message = ticket.reassigned
        ? `Overdue ticket #${ticket.id} auto-reassigned from ${ticket.old_assignee?.full_name || 'previous agent'} to ${ticket.new_assignee?.full_name || 'another agent'}: ${ticket.subject}`
        : `Overdue ticket escalated: #${ticket.id} ${ticket.subject}`;
      await notificationService.notifyAdmins(null, {
        type: 'escalated',
        ticketId: ticket.id,
        message,
      });
    }
  }

  return escalated;
}

async function requestReopen({ ticketId, actorId, actorRole }) {
  const requested = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const current = rows[0];
    if (!current) {
      throw new AppError(404, 'Ticket not found');
    }
    if (!['resolved', 'closed'].includes(current.status)) {
      throw new AppError(400, 'Only resolved or closed tickets can be reopened');
    }

    if (actorRole !== 'admin') {
      if (current.created_by !== actorId) {
        throw new AppError(403, 'You can only request to reopen your own tickets');
      }
      const finishedAt = current.closed_at || current.resolved_at;
      const reopenWindowMs = 7 * 24 * 60 * 60 * 1000;
      if (finishedAt && Date.now() - new Date(finishedAt).getTime() > reopenWindowMs) {
        throw new AppError(400, 'This ticket can no longer be reopened (7-day window)');
      }
    }

    const existing = await client.query(
      "SELECT id FROM ticket_reopen_requests WHERE ticket_id = $1 AND status = 'pending' LIMIT 1",
      [ticketId]
    );
    if (existing.rows[0]) {
      throw new AppError(400, 'A reopen request is already pending for this ticket');
    }

    const requestResult = await client.query(
      'INSERT INTO ticket_reopen_requests (ticket_id, requested_by) VALUES ($1, $2) RETURNING id',
      [ticketId, actorId]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
       VALUES ($1, $2, 'reopen_requested', $3)`,
      [ticketId, actorId, `Requested to reopen from ${current.status}`]
    );

    const userResult = await client.query('SELECT full_name FROM users WHERE id = $1', [actorId]);
    return {
      ticket: current,
      requestId: requestResult.rows[0].id,
      requesterName: userResult.rows[0]?.full_name || 'Requester',
    };
  });

  const adminIds = await notificationService.getAdminIds(actorId);
  if (adminIds.length) {
    await notificationService.createMany(adminIds, {
      type: 'reopen_request',
      ticketId,
      message: `${requested.requesterName} requested to reopen ticket #${ticketId}: ${requested.ticket.subject}`,
      subject: `Reopen request: #${ticketId} ${requested.ticket.subject}`,
      senderId: actorId,
    });
  }

  return findById(ticketId);
}

async function reopenTicket({ ticketId, actorId, actorRole }) {
  const updated = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const current = rows[0];
    if (!current) {
      throw new AppError(404, 'Ticket not found');
    }
    if (!['resolved', 'closed'].includes(current.status)) {
      throw new AppError(400, 'Only resolved or closed tickets can be reopened');
    }

    if (actorRole !== 'admin') {
      if (current.created_by !== actorId) {
        throw new AppError(403, 'You can only reopen your own tickets');
      }
      const finishedAt = current.closed_at || current.resolved_at;
      const reopenWindowMs = 7 * 24 * 60 * 60 * 1000;
      if (finishedAt && Date.now() - new Date(finishedAt).getTime() > reopenWindowMs) {
        throw new AppError(400, 'This ticket can no longer be reopened (7-day window)');
      }
    }

    const dueAt = new Date(Date.now() + SLA_HOURS[current.priority] * 3600000);

    const { rows: updatedRows } = await client.query(
      `UPDATE tickets
       SET status = 'pending',
           resolved_at = NULL,
           closed_at = NULL,
           escalated_at = NULL,
           due_at = $2,
           reopen_count = reopen_count + 1,
           updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [ticketId, dueAt]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
       VALUES ($1, $2, 'reopened', $3)`,
      [ticketId, actorId, `Reopened from ${current.status}`]
    );

    await client.query(
      `UPDATE ticket_reopen_requests
       SET status = 'approved', resolved_at = now(), resolved_by = $2
       WHERE ticket_id = $1 AND status = 'pending'`,
      [ticketId, actorId]
    );

    return updatedRows[0];
  });

  const ticket = await findById(updated.id);
  const recipients = new Set(
    [ticket.assigned_to, ticket.created_by].filter((id) => id && id !== actorId)
  );
  await notificationService.createMany([...recipients], {
    type: 'reopened',
    ticketId: ticket.id,
    message: `Ticket #${ticket.id} was reopened: ${ticket.subject}`,
  });

  return ticket;
}

async function saveResolution({ ticketId, actorId, actorRole, resolution, botUsable }) {
  const saved = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const current = rows[0];
    if (!current) {
      throw new AppError(404, 'Ticket not found');
    }
    if (!['resolved', 'closed'].includes(current.status)) {
      throw new AppError(400, 'Resolution can only be saved for resolved or closed tickets');
    }
    if (actorRole !== 'admin' && current.assigned_to !== actorId) {
      throw new AppError(403, 'You can only update the resolution of tickets assigned to you');
    }

    const text = String(resolution || '').trim();

    const { rows: updatedRows } = await client.query(
      `UPDATE tickets
       SET resolution = $2, bot_usable = $3, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [ticketId, text || null, botUsable === true]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
       VALUES ($1, $2, 'resolution_saved', $3)`,
      [ticketId, actorId, botUsable === true ? 'resolution shared with HelpBot' : 'resolution saved (not shared)']
    );

    return updatedRows[0];
  });

  return findById(saved.id);
}

async function updatePriority({ ticketId, actorId, priority }) {
  const ticket = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const current = rows[0];

    if (!current) {
      throw new AppError(404, 'Ticket not found');
    }
    if (current.priority === priority) {
      throw new AppError(400, `Priority is already "${priority}"`);
    }


    const dueAt = new Date(new Date(current.created_at).getTime() + SLA_HOURS[priority] * 3600000);

    const { rows: updatedRows } = await client.query(
      `UPDATE tickets
       SET priority = $2, due_at = $3, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [ticketId, priority, dueAt]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
       VALUES ($1, $2, 'priority_changed', $3)`,
      [ticketId, actorId, `from ${current.priority} to ${priority} (due date recalculated)`]
    );

    return updatedRows[0];
  });

  return findById(ticket.id);
}

async function updateCategory({ ticketId, actorId, categoryId }) {
  const ticket = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const current = rows[0];

    if (!current) {
      throw new AppError(404, 'Ticket not found');
    }

    let categoryLabel = 'category removed';
    if (categoryId != null) {
      const cat = (
        await client.query(
          `SELECT c.name, p.name AS parent_name
           FROM categories c
           LEFT JOIN categories p ON p.id = c.parent_id
           WHERE c.id = $1`,
          [categoryId]
        )
      ).rows[0];

      if (!cat) {
        throw new AppError(404, 'Category not found');
      }
      categoryLabel = `category: ${cat.parent_name ? `${cat.parent_name} > ${cat.name}` : cat.name}`;
    }

    await client.query(
      `UPDATE tickets
       SET category_id = $2, updated_at = now()
       WHERE id = $1`,
      [ticketId, categoryId]
    );

    await client.query(
      `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
       VALUES ($1, $2, 'category_changed', $3)`,
      [ticketId, actorId, categoryLabel]
    );

    return current;
  });

  return findById(ticket.id);
}

async function assignTicket({ ticketId, actorId, assignedTo, groupId }) {
  const ticket = await withTransaction(async (client) => {
    const { rows } = await client.query(
      'SELECT * FROM tickets WHERE id = $1 FOR UPDATE',
      [ticketId]
    );
    const ticket = rows[0];

    if (!ticket) {
      throw new AppError(404, 'Ticket not found');
    }
    if (ticket.status === 'closed') {
      throw new AppError(400, 'Cannot assign a closed ticket');
    }

    let technician = null;
    if (assignedTo != null) {
      const tech = (
        await client.query(
          'SELECT full_name, role, max_open_tickets FROM users WHERE id = $1',
          [assignedTo]
        )
      ).rows[0];
      if (!tech) {
        throw new AppError(404, 'Technician not found');
      }
      if (tech.role !== 'technician') {
        throw new AppError(400, 'assigned_to must be a technician');
      }
      technician = tech;
    }


    if (technician && assignedTo !== ticket.assigned_to) {
      const capacity = (
        await client.query(
          `SELECT COALESCE(
             $1::int,
             (SELECT NULLIF(value, '')::int FROM settings WHERE key = 'default_max_open_tickets'),
             5
           ) AS capacity`,
          [technician.max_open_tickets]
        )
      ).rows[0].capacity;

      const open = (
        await client.query(
          `SELECT count(*)::int AS open
           FROM tickets
           WHERE assigned_to = $1 AND status IN ('pending', 'in_progress') AND id <> $2`,
          [assignedTo, ticketId]
        )
      ).rows[0].open;

      if (capacity != null && open >= capacity) {
        throw new AppError(
          400,
          `${technician.full_name} is at capacity (${open}/${capacity}). Reassign to another agent or raise the capacity.`
        );
      }
    }

    let group = null;
    if (groupId != null) {
      const g = (
        await client.query('SELECT name FROM groups WHERE id = $1', [groupId])
      ).rows[0];
      if (!g) {
        throw new AppError(404, 'Group not found');
      }
      group = g;
    }

    const nextAssignedTo = assignedTo === undefined ? ticket.assigned_to : assignedTo;
    const nextGroupId = groupId === undefined ? ticket.group_id : groupId;

    const { rows: updatedRows } = await client.query(
      `UPDATE tickets
       SET assigned_to = $2, group_id = $3, updated_at = now()
       WHERE id = $1
       RETURNING *`,
      [ticketId, nextAssignedTo, nextGroupId]
    );

    if (assignedTo !== undefined && nextAssignedTo != null) {
      await client.query(
        'UPDATE users SET last_assigned_at = now() WHERE id = $1',
        [nextAssignedTo]
      );
    }

    const previousAssigneeId = ticket.assigned_to;
    let previousAgent = null;
    if (previousAssigneeId != null) {
      const previousResult = await client.query(
        'SELECT full_name FROM users WHERE id = $1',
        [previousAssigneeId]
      );
      previousAgent = previousResult.rows[0] || null;
    }

    const assigneeChanged =
      assignedTo !== undefined &&
      String(nextAssignedTo ?? '') !== String(previousAssigneeId ?? '');

    if (
      assigneeChanged &&
      previousAssigneeId != null &&
      !['resolved', 'closed'].includes(ticket.status)
    ) {
      const overdue = ticket.due_at && new Date(ticket.due_at).getTime() < Date.now();
      const assignedBeforeDue =
        overdue && (await wasAssignedBeforeDue(client, ticketId, ticket.due_at));
      if (overdue) {
        await recordDeadlineMiss(client, ticket, previousAssigneeId, actorId);
      }
      const reason = nextAssignedTo == null ? 'unassigned' : 'reassigned';
      const overdueSuffix = assignedBeforeDue ? ' — overdue' : '';
      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
         VALUES ($1, $2, 'unassigned', $3)`,
        [
          ticketId,
          actorId,
          `${previousAgent?.full_name || 'Previous agent'} did not complete this ticket (${reason})${overdueSuffix}`,
        ]
      );
    }

    const changes = [];
    if (assignedTo !== undefined && nextAssignedTo != null) {
      changes.push(`assigned to ${technician.full_name}`);
    }
    if (groupId !== undefined) {
      changes.push(group ? `group: ${group.name}` : 'group removed');
    }

    if (changes.length) {
      const note = changes.join(', ');
      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
         VALUES ($1, $2, 'assigned', $3)`,
        [ticketId, actorId, note]
      );
    }

    return updatedRows[0];
  });

  const updated = await findById(ticket.id);

  if (assignedTo != null && assignedTo !== actorId) {
    await notificationService.createMany([assignedTo], {
      type: 'assigned',
      ticketId: updated.id,
      message: `Ticket #${updated.id} was assigned to you: ${updated.subject}`,
    });
  }

  if (groupId !== undefined && updated.group_id && !updated.assigned_to) {

    const memberIds = await groupService.findMemberIds(updated.group_id);
    await notificationService.createMany(
      memberIds.filter((id) => id !== actorId),
      {
        type: 'assigned',
        ticketId: updated.id,
        message: `Ticket #${updated.id} was assigned to your group: ${updated.subject}`,
      }
    );
  }

  return updated;
}

async function deleteTicket(id) {
  const { rowCount } = await pool.query('DELETE FROM tickets WHERE id = $1', [id]);
  if (rowCount === 0) {
    throw new AppError(404, 'Ticket not found');
  }
}

async function findRecent({ createdBy, assignedTo, limit = 10 }) {
  const column = createdBy ? 't.created_by' : 't.assigned_to';
  const value = createdBy || assignedTo;

  const { rows } = await pool.query(
    `${TICKET_SELECT} WHERE ${column} = $1 ORDER BY t.created_at DESC LIMIT $2`,
    [value, limit]
  );
  return rows;
}

async function findMissedDeadlinesByAgent(agentId) {
  const { rows } = await pool.query(
    `SELECT m.id, m.ticket_id, m.due_at, m.missed_at,
            t.subject, t.status, t.priority,
            c.name AS category_name,
            cp.name AS category_parent_name
     FROM agent_deadline_misses m
     JOIN tickets t ON t.id = m.ticket_id
     LEFT JOIN categories c ON c.id = t.category_id
     LEFT JOIN categories cp ON cp.id = c.parent_id
     WHERE m.agent_id = $1
     ORDER BY m.missed_at DESC, m.id DESC`,
    [agentId]
  );
  return rows;
}

async function findHistory(ticketId) {
  const { rows } = await pool.query(
    `SELECT h.id, h.action, h.from_status, h.to_status, h.note, h.created_at,
            u.full_name AS actor_name
     FROM ticket_history h
     LEFT JOIN users u ON u.id = h.actor_id
     WHERE h.ticket_id = $1
     ORDER BY h.created_at ASC, h.id ASC`,
    [ticketId]
  );
  return rows;
}

async function findAttachments(ticketId) {
  const { rows } = await pool.query(
    `SELECT id, file_name, file_url, created_at
     FROM ticket_attachments
     WHERE ticket_id = $1
     ORDER BY id ASC`,
    [ticketId]
  );
  return rows;
}

module.exports = {
  create,
  findById,
  findAll,
  findAllByUser,
  findAllForTechnician,
  updateStatus,
  escalateOverdueTickets,
  requestReopen,
  reopenTicket,
  saveResolution,
  updatePriority,
  updateCategory,
  assignTicket,
  notifyDueSoonTickets,
  deleteTicket,
  findRecent,
  findHistory,
  findMissedDeadlinesByAgent,
  findAttachments,
};
