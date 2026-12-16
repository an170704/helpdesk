const pool = require('../../config/db');
const AppError = require('../../utils/AppError');
const settingService = require('../settings/setting.service');
const ticketService = require('./ticket.service');

const FALLBACK_CAPACITY = 5;

function compareByLastAssignment(a, b) {
  const aTime = a.last_assigned_at ? new Date(a.last_assigned_at).getTime() : 0;
  const bTime = b.last_assigned_at ? new Date(b.last_assigned_at).getTime() : 0;
  if (aTime !== bTime) return aTime - bTime;
  return a.id - b.id;
}

async function getDefaultCapacity() {
  const raw = await settingService.getValue(settingService.KEY_DEFAULT_MAX_OPEN_TICKETS);
  return raw != null && /^\d+$/.test(raw) ? Number(raw) : FALLBACK_CAPACITY;
}



async function pickAgentForGroup(groupId) {
  const groupResult = await pool.query(
    'SELECT id, assignment_mode FROM groups WHERE id = $1',
    [groupId]
  );
  const group = groupResult.rows[0];
  if (!group) {
    throw new AppError(404, 'Group not found');
  }
  if (group.assignment_mode === 'manual') {
    return null;
  }

  const defaultCapacity = await getDefaultCapacity();

  const { rows } = await pool.query(
    `SELECT u.id, u.full_name, u.max_open_tickets, u.last_assigned_at,
            (SELECT count(*)::int
             FROM tickets t
             WHERE t.assigned_to = u.id AND t.status IN ('pending', 'in_progress')) AS open_tickets
     FROM group_members gm
     JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1 AND u.role = 'technician' AND u.is_active = TRUE
     ORDER BY u.id`,
    [groupId]
  );

  const candidates = rows.filter((member) => {
    const capacity = member.max_open_tickets == null ? defaultCapacity : member.max_open_tickets;
    return member.open_tickets < capacity;
  });

  if (!candidates.length) {
    return null;
  }

  candidates.sort((a, b) => {
    if (group.assignment_mode === 'load_based' && a.open_tickets !== b.open_tickets) {
      return a.open_tickets - b.open_tickets;
    }
    return compareByLastAssignment(a, b);
  });

  return candidates[0];
}



async function autoAssignTicket(ticketId, { actorId = null } = {}) {
  const ticket = await ticketService.findById(ticketId);
  if (!ticket) {
    throw new AppError(404, 'Ticket not found');
  }

  if (ticket.assigned_to || ['resolved', 'closed'].includes(ticket.status)) {
    return ticket;
  }


  if (ticket.due_at && new Date(ticket.due_at).getTime() < Date.now()) {
    return ticket;
  }

  let groupId = ticket.group_id;
  if (!groupId && ticket.category_id) {
    const category = await pool.query(
      'SELECT group_id FROM categories WHERE id = $1',
      [ticket.category_id]
    );
    groupId = category.rows[0] ? category.rows[0].group_id : null;
  }


  if (!groupId) {
    const fallback = await pool.query(
      "SELECT id FROM groups WHERE lower(name) = 'general' LIMIT 1"
    );
    groupId = fallback.rows[0] ? fallback.rows[0].id : null;
  }

  if (!groupId) {
    return ticket;
  }

  if (!ticket.group_id) {
    await pool.query(
      'UPDATE tickets SET group_id = $2, updated_at = now() WHERE id = $1',
      [ticket.id, groupId]
    );
  }

  const { rows } = await pool.query(
    'SELECT id, assignment_mode FROM groups WHERE id = $1',
    [groupId]
  );
  const group = rows[0];

  if (!group || group.assignment_mode === 'manual') {
    return ticket;
  }

  const agent = await pickAgentForGroup(group.id);
  if (!agent) {
    return ticket;
  }

  await ticketService.assignTicket({
    ticketId: ticket.id,
    actorId,
    assignedTo: agent.id,
  });

  return ticketService.findById(ticket.id);
}

async function previewAutoAssign({ ticketIds = null } = {}) {
  const defaultCapacity = await getDefaultCapacity();
  const groupRows = (
    await pool.query('SELECT id, name, assignment_mode FROM groups')
  ).rows;
  const groupById = new Map(groupRows.map((group) => [group.id, group]));
  const general = groupRows.find((group) => group.name.toLowerCase() === 'general');
  const membersByGroup = new Map();

  async function getGroupMembers(groupId) {
    if (!membersByGroup.has(groupId)) {
      const { rows } = await pool.query(
        `SELECT u.id, u.full_name, u.max_open_tickets, u.last_assigned_at,
                (SELECT count(*)::int
                 FROM tickets t
                 WHERE t.assigned_to = u.id AND t.status IN ('pending', 'in_progress')) AS open_tickets
         FROM group_members gm
         JOIN users u ON u.id = gm.user_id
         WHERE gm.group_id = $1 AND u.role = 'technician' AND u.is_active = TRUE
         ORDER BY u.id`,
        [groupId]
      );
      membersByGroup.set(
        groupId,
        rows.map((row) => ({
          ...row,
          capacity: row.max_open_tickets == null ? defaultCapacity : row.max_open_tickets,
        }))
      );
    }
    return membersByGroup.get(groupId);
  }

  let tickets;
  if (Array.isArray(ticketIds)) {
    const ids = [...new Set(ticketIds.map(Number).filter(Number.isInteger))];
    if (!ids.length) return [];
    const { rows } = await pool.query(
      `SELECT id, status, assigned_to, group_id, category_id, due_at
       FROM tickets
       WHERE id = ANY($1::int[])`,
      [ids]
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    tickets = ids.map((id) => byId.get(id)).filter(Boolean);
  } else {
    const { rows } = await pool.query(
      `SELECT id, status, assigned_to, group_id, category_id, due_at
       FROM tickets
       WHERE assigned_to IS NULL AND status IN ('pending', 'in_progress')
       ORDER BY created_at DESC, id DESC`
    );
    tickets = rows;
  }

  const now = Date.now();
  const proposals = [];
  let sequence = 0;

  for (const ticket of tickets) {
    if (ticket.assigned_to) continue;
    if (!['pending', 'in_progress'].includes(ticket.status)) continue;
    if (ticket.due_at && new Date(ticket.due_at).getTime() < now) continue;

    let groupId = ticket.group_id;
    if (!groupId && ticket.category_id) {
      const { rows } = await pool.query(
        'SELECT group_id FROM categories WHERE id = $1',
        [ticket.category_id]
      );
      groupId = rows[0] ? rows[0].group_id : null;
    }
    if (!groupId && general) groupId = general.id;
    if (!groupId) continue;

    const group = groupById.get(groupId);
    if (!group || group.assignment_mode === 'manual') continue;

    const members = await getGroupMembers(groupId);
    const candidates = members.filter((member) => member.open_tickets < member.capacity);
    if (!candidates.length) continue;

    candidates.sort((a, b) => {
      if (group.assignment_mode === 'load_based' && a.open_tickets !== b.open_tickets) {
        return a.open_tickets - b.open_tickets;
      }
      return compareByLastAssignment(a, b);
    });

    const agent = candidates[0];
    sequence += 1;
    proposals.push({
      ticket_id: ticket.id,
      assigned_to: agent.id,
      group_id: ticket.group_id == null ? groupId : undefined,
      agent_name: agent.full_name,
      group_name: group.name,
    });
    agent.open_tickets += 1;
    agent.last_assigned_at = new Date(now + sequence).toISOString();
  }

  return proposals;
}

module.exports = { pickAgentForGroup, autoAssignTicket, previewAutoAssign };
