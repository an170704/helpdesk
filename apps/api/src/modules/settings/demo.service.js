const pool = require('../../config/db');
const AppError = require('../../utils/AppError');
const settingService = require('./setting.service');

const TEST_GROUP_NAME = 'Test';
const TEST_TICKET_COUNT = 12;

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

// Creates a few overdue (but NOT yet escalated) tickets so the admin can then
// demonstrate the "Escalate overdue" action manually. Re-runnable: previous
// demo tickets are removed first.
async function createOverdueDemoTickets(adminId) {
  const client = await pool.connect();
  let created = 0;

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
          adminId,
          group.id,
        ]
      );

      await client.query(
        `INSERT INTO ticket_history (ticket_id, actor_id, action, to_status, created_at)
         VALUES ($1, $2, 'created', 'pending', now() - interval '3 hours')`,
        [rows[0].id, adminId]
      );

      created += 1;
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  return { created };
}

module.exports = {
  getDemoStatus,
  activateTestData,
  deactivateTestData,
  createOverdueDemoTickets,
};
