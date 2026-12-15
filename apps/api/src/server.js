require('dotenv').config();
const app = require('./app');
const ticketService = require('./modules/tickets/ticket.service');
const emailService = require('./modules/email/email.service');
const inboundService = require('./modules/email/inbound.service');

const PORT = process.env.PORT || 3000;
const ESCALATION_INTERVAL_MS = 5 * 60 * 1000;
const DUE_SOON_INTERVAL_MS = 60 * 1000;
const EMAIL_INTERVAL_MS = 2 * 1000;
const INBOUND_INTERVAL_MS = 5 * 1000;

app.listen(PORT, () => {
  console.log(`API running at http://localhost:${PORT}`);
});

async function runOverdueEscalation() {
  try {
    // Demo overdue tickets notify the admin immediately and wait for the
    // manual Escalate button instead of being auto-escalated by the scheduler.
    const tickets = await ticketService.escalateOverdueTickets({ excludeDemo: true });
    if (tickets.length) {
      console.log(`Escalated ${tickets.length} overdue ticket(s)`);
    }
  } catch (err) {
    console.error('Overdue escalation failed:', err.message);
  }
}

async function runDueSoonReminders() {
  try {
    const tickets = await ticketService.notifyDueSoonTickets();
    if (tickets.length) {
      console.log(`Sent due-soon reminder(s) for ${tickets.length} ticket(s)`);
    }
  } catch (err) {
    console.error('Due-soon reminder failed:', err.message);
  }
}

// Catch tickets that became overdue while the server was idle, then poll periodically.
setTimeout(runOverdueEscalation, 15000);
setInterval(runOverdueEscalation, ESCALATION_INTERVAL_MS);
setTimeout(runDueSoonReminders, 10000);
setInterval(runDueSoonReminders, DUE_SOON_INTERVAL_MS);

async function runEmailQueue() {
  try {
    const result = await emailService.processOutbox(20);
    if (result.sent || result.failed) {
      console.log(`Email queue: ${result.sent} sent, ${result.failed} failed`);
    }
  } catch (err) {
    console.error('Email queue failed:', err.message);
  }
}

setTimeout(runEmailQueue, 5000);
setInterval(runEmailQueue, EMAIL_INTERVAL_MS);

async function runEmailInbound() {
  try {
    const result = await inboundService.processInbound(50);
    if (result.processed || result.rejected || result.ignored) {
      console.log(
        `Email inbound: ${result.processed} replies, ${result.rejected} rejected, ${result.ignored} ignored`
      );
    }
  } catch (err) {
    console.error('Email inbound failed:', err.message);
  }
}

setTimeout(runEmailInbound, 8000);
setInterval(runEmailInbound, INBOUND_INTERVAL_MS);
