// Sends a demo reply through Mailpit SMTP and immediately runs the inbound poll,
// so the reply becomes a ticket comment without opening Settings.
//
// Usage:
//   node tools/send-demo-reply.js 112 "Confirmed, the issue is resolved."
//   node tools/send-demo-reply.js reply+112@hurtdesk.local "Confirmed, the issue is resolved."
//
// The sender is t1@company.com, the assigned agent for the demo assignment
// emails; use it only for tickets assigned to that agent.

const nodemailer = require('../apps/api/node_modules/nodemailer');

const API_URL = process.env.API_URL || 'http://127.0.0.1:3000';
const FROM = process.env.DEMO_REPLY_FROM || 't1@company.com';
const [, , target, ...bodyParts] = process.argv;

if (!target) {
  console.error(
    'Usage: node tools/send-demo-reply.js <ticket-id|reply+<id>@hurtdesk.local> ["body"]'
  );
  process.exit(1);
}

const to = /^\d+$/.test(target) ? `reply+${target}@hurtdesk.local` : target;
const idMatch = to.match(/reply\+(\d+)@/i);

if (!idMatch) {
  console.error('Target must be a ticket id or a reply+<id>@hurtdesk.local address.');
  process.exit(1);
}

const ticketId = idMatch[1];
const body = bodyParts.join(' ').trim() || 'Confirmed, the issue is resolved.';
const subject = `Re: [HurtDesk] Ticket #${ticketId}`;

const smtp = nodemailer.createTransport({
  host: '127.0.0.1',
  port: 1025,
  secure: false,
});

async function triggerInbound() {
  const login = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@company.com', password: '123456' }),
  });

  if (!login.ok) {
    throw new Error(`admin login failed (HTTP ${login.status})`);
  }

  const { token } = await login.json();
  const response = await fetch(`${API_URL}/api/settings/email/inbound/process`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`inbound poll failed (HTTP ${response.status})`);
  }

  const result = await response.json();
  console.log(
    `Inbound: ${result.processed ?? 0} processed, ${result.rejected ?? 0} rejected, ${result.ignored ?? 0} ignored`
  );
}

(async () => {
  const info = await smtp.sendMail({
    from: FROM,
    to,
    subject,
    text: body,
  });

  console.log(`Reply sent to ${to}: ${info.messageId}`);
  await triggerInbound();
  console.log('Open the ticket to show the new public comment.');
})().catch((err) => {
  console.error('FAILED:', err.message);
  process.exit(1);
});
