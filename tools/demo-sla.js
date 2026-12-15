// Triggers the SLA demo for one assigned ticket.
//
// Usage:
//   node tools/demo-sla.js due-soon <ticket-id>
//   node tools/demo-sla.js overdue <ticket-id>
//
// due-soon: sets the deadline to 5 minutes from now and sends the due-soon
// notification/email to the assigned agent and admins.
// overdue: sets the deadline to 1 minute ago and runs overdue escalation
// immediately, sending the overdue notification/email to the agent and admins.

const path = require('path');

const apiDir = path.join(__dirname, '..', 'apps', 'api');
require(path.join(apiDir, 'node_modules', 'dotenv')).config({
  path: path.join(apiDir, '.env'),
});

const pool = require(path.join(apiDir, 'src', 'config', 'db'));
const ticketService = require(path.join(apiDir, 'src', 'modules', 'tickets', 'ticket.service'));

const [, , action, ticketIdArg] = process.argv;

if (!action || !/^\d+$/.test(ticketIdArg || '') || !['due-soon', 'overdue'].includes(action)) {
  console.error('Usage: node tools/demo-sla.js <due-soon|overdue> <ticket-id>');
  process.exit(1);
}

const ticketId = Number(ticketIdArg);

async function main() {
  const { rows } = await pool.query(
    `SELECT t.id, t.subject, t.status, t.assigned_to, t.escalated_at, u.email AS assignee_email
     FROM tickets t
     LEFT JOIN users u ON u.id = t.assigned_to
     WHERE t.id = $1`,
    [ticketId]
  );
  const ticket = rows[0];

  if (!ticket) {
    throw new Error(`Ticket #${ticketId} not found`);
  }
  if (!ticket.assigned_to) {
    throw new Error(`Ticket #${ticketId} must be assigned to an agent first`);
  }

  if (action === 'due-soon') {
    await pool.query(
      "UPDATE tickets SET due_at = now() + interval '5 minutes', updated_at = now() WHERE id = $1",
      [ticketId]
    );
    const notified = await ticketService.notifyDueSoonTickets({ ticketId });
    if (!notified.length) {
      throw new Error(
        `Due-soon notification was not sent for ticket #${ticketId} (maybe already reminded or not in pending/in_progress)`
      );
    }
    console.log(`Ticket #${ticketId} is due in 5 minutes. Due-soon notification sent to agent and admins.`);
  }

  if (action === 'overdue') {
    await pool.query(
      "UPDATE tickets SET due_at = now() - interval '1 minute', updated_at = now() WHERE id = $1",
      [ticketId]
    );
    const escalated = await ticketService.escalateOverdueTickets();
    const result = escalated.find((item) => item.id === ticketId);
    if (!result) {
      throw new Error(
        `Ticket #${ticketId} was not escalated (maybe already escalated, resolved or closed)`
      );
    }
    if (result.reassigned && result.new_assignee) {
      console.log(
        `Ticket #${ticketId} is overdue. Auto-reassigned from ${ticket.assignee_email} to ${result.new_assignee.email}. Notifications sent to old agent, new agent and admins.`
      );
    } else {
      console.log(
        `Ticket #${ticketId} is overdue and escalated. No replacement agent available; notifications sent to ${ticket.assignee_email} and admins.`
      );
    }
  }
}

main()
  .then(async () => {
    // Let the immediate email queue finish before closing the shared pool.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await pool.end();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('FAILED:', err.message);
    try {
      await pool.end();
    } catch {
      // ignore
    }
    process.exit(1);
  });
