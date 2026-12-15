const pool = require('../../config/db');
const AppError = require('../../utils/AppError');
const settingService = require('./setting.service');
const notificationService = require('../notifications/notification.service');

const TEST_GROUP_NAME = 'Test';
const TEST_TICKET_COUNT = 12;

// The order is intentional: T4 is the oldest, then T1, T2, T3, T5, T6.
// This helper only resets last_assigned_at; capacity and assignment mode are
// left as configured by the demo setup.
const AUTO_ASSIGN_AGENTS = [
  { email: 't1@company.com', age: '5 hours' },
  { email: 't2@company.com', age: '4 hours' },
  { email: 't3@company.com', age: '3 hours' },
  { email: 't4@company.com', age: '6 hours' },
  { email: 't5@company.com', age: '2 hours' },
  { email: 't6@company.com', age: '1 hour' },
];

async function getDemoStatus() {
  const [modeValue, groupResult] = await Promise.all([
    settingService.getValue(settingService.KEY_DEMO_TEST_MODE),
    pool.query('SELECT id FROM groups WHERE lower(name) = $1 LIMIT 1', [
      TEST_GROUP_NAME.toLowerCase(),
    ]),
  ]);

  const group = groupResult.rows[0] || null;
  let testTickets = 0;

  if (group) {
    const { rows } = await pool.query(
      "SELECT count(*)::int AS n FROM tickets WHERE group_id = $1 AND subject ILIKE 'Example %'",
      [group.id]
    );
    testTickets = rows[0].n;
  }

  return {
    testMode: modeValue === 'true' && testTickets > 0,
    testGroupId: group ? group.id : null,
    testTickets,
  };
}

async function activateTestData(adminId) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const groupResult = await client.query(
      'SELECT id FROM groups WHERE lower(name) = $1 LIMIT 1',
      [TEST_GROUP_NAME.toLowerCase()]
    );
    const group = groupResult.rows[0];

    if (!group) {
      throw new AppError(404, 'Test group not found — the auto-assignment demo group is missing');
    }

    await client.query(
      "DELETE FROM tickets WHERE group_id = $1 AND subject ILIKE 'Example %'",
      [group.id]
    );

    for (let index = 1; index <= TEST_TICKET_COUNT; index += 1) {
      const { rows } = await client.query(
        `INSERT INTO tickets
           (subject, description, status, priority, created_by, group_id, due_at, created_at, updated_at)
         VALUES ($1, $2, 'pending', 'medium', $3, $4,
                 now() + interval '2 days',
                 now() - ($5 * interval '1 minute'),
                 now() - ($5 * interval '1 minute'))
         RETURNING id`,
        [
          `Example ${index}`,
          `Auto-assignment demo ticket ${index}.`,
          adminId,
          group.id,
          index,
        ]
      );

      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, to_status, created_at)
         VALUES ($1, $2, 'created', 'pending', now() - ($3 * interval '1 minute'))`,
        [rows[0].id, adminId, index]
      );
    }

    await client.query(
      `INSERT INTO settings (key, value, updated_at)
       VALUES ($1, 'true', now())
       ON CONFLICT (key) DO UPDATE SET value = 'true', updated_at = now()`,
      [settingService.KEY_DEMO_TEST_MODE]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return getDemoStatus();
}

async function deactivateTestData() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const groupResult = await client.query(
      'SELECT id FROM groups WHERE lower(name) = $1 LIMIT 1',
      [TEST_GROUP_NAME.toLowerCase()]
    );

    if (groupResult.rows[0]) {
      await client.query(
        "DELETE FROM tickets WHERE group_id = $1 AND subject ILIKE 'Example %'",
        [groupResult.rows[0].id]
      );
    }

    await client.query(
      `INSERT INTO settings (key, value, updated_at)
       VALUES ($1, 'false', now())
       ON CONFLICT (key) DO UPDATE SET value = 'false', updated_at = now()`,
      [settingService.KEY_DEMO_TEST_MODE]
    );

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return getDemoStatus();
}

// Resets only last_assigned_at for the Test agents, so the rotation starts
// from T4 oldest -> T1 -> T2 -> T3 -> T5 -> T6. It does not change capacity,
// assignment mode, or any ticket assignment.
async function resetAgentLastAssigned() {
  const client = await pool.connect();
  let updated = 0;

  try {
    await client.query('BEGIN');

    for (const agent of AUTO_ASSIGN_AGENTS) {
      const result = await client.query(
        `UPDATE users
         SET last_assigned_at = now() - ($2::interval)
         WHERE email = $1`,
        [agent.email, agent.age]
      );
      updated += result.rowCount;
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return { updated };
}

// Creates a few overdue (but NOT yet escalated) tickets so the admin can then
// demonstrate the "Escalate overdue" action manually. Re-runnable: previous
// demo tickets are removed first.
async function createOverdueDemoTickets(adminId) {
  const client = await pool.connect();
  let created = 0;
  const createdTickets = [];

  try {
    await client.query('BEGIN');

    let groupResult = await client.query(
      "SELECT id FROM groups WHERE lower(name) = 'test' LIMIT 1"
    );
    if (!groupResult.rows[0]) {
      groupResult = await client.query(
        "SELECT id FROM groups WHERE lower(name) = 'general' LIMIT 1"
      );
    }
    const group = groupResult.rows[0];
    if (!group) {
      throw new AppError(404, 'No demo group found (Test or General)');
    }

    const requester = (
      await client.query("SELECT id FROM users WHERE email = 'user@company.com'")
    ).rows[0];
    const creatorId = requester ? requester.id : adminId;

    await client.query("DELETE FROM tickets WHERE subject ILIKE 'Overdue demo %'");

    for (let index = 1; index <= 3; index += 1) {
      const { rows } = await client.query(
        `INSERT INTO tickets
           (subject, description, status, priority, created_by, group_id,
            due_at, created_at, updated_at)
         VALUES ($1, $2, 'pending', 'high', $3, $4,
                 now() - interval '2 hours',
                 now() - interval '3 hours',
                 now() - interval '3 hours')
         RETURNING id`,
        [
          `Overdue demo ${index}`,
          `Escalation demo ticket ${index}: its SLA due date is already in the past.`,
          creatorId,
          group.id,
        ]
      );

      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, to_status, created_at)
         VALUES ($1, $2, 'created', 'pending', now() - interval '3 hours')`,
        [rows[0].id, creatorId]
      );

      createdTickets.push({ id: rows[0].id, subject: `Overdue demo ${index}` });
      created += 1;
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // The real scheduler notifies admins when a ticket becomes overdue. For the
  // demo, send that notification immediately after the tickets are committed.
  for (const ticket of createdTickets) {
    try {
      await notificationService.notifyAdmins(null, {
        type: 'overdue',
        ticketId: ticket.id,
        message: `Ticket #${ticket.id} is overdue: ${ticket.subject}`,
      });
    } catch (err) {
      console.error('Overdue demo notification failed:', err.message);
    }
  }

  return { created };
}

const HARDWARE_DEMO_AGENTS = {
  tech1: { email: 'tech1@company.com', age: '3 days', label: 'Tech1 (oldest last assigned)' },
  tech4: { email: 'tech4@company.com', age: '1 hour', label: 'Tech4 (idle / recent last assigned)' },
};

async function resetHardwareAgentLastAssigned(agentKey) {
  const agent = HARDWARE_DEMO_AGENTS[agentKey];
  if (!agent) throw new AppError(404, 'Hardware demo agent not found');

  const result = await pool.query(
    `UPDATE users
     SET last_assigned_at = now() - ($2::interval)
     WHERE lower(email) = lower($1)`,
    [agent.email, agent.age]
  );
  if (!result.rowCount) throw new AppError(404, 'Hardware demo agent not found');

  return { updated: result.rowCount, agent: agentKey, label: agent.label };
}

module.exports = {
  getDemoStatus,
  activateTestData,
  deactivateTestData,
  resetAgentLastAssigned,
  resetHardwareAgentLastAssigned,
  createOverdueDemoTickets,
};
