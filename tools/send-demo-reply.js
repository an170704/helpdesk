// Sends a demo reply through Mailpit SMTP and immediately runs the inbound poll,
// so the reply becomes a ticket comment without opening Settings.
//
// Usage:
//   node tools/send-demo-reply.js 112 "Confirmed, the issue is resolved."
//   node tools/send-demo-reply.js reply+112@hurtdesk.local "Confirmed, the issue is resolved."
//
// The sender is resolved from the ticket's assigned agent, so the reply is
// accepted as a comment from that agent.

const nodemailer = require('../apps/api/node_modules/nodemailer');

const API_URL = process.env.API_URL || 'http://127.0.0.1:3000';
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

async function adminLogin() {
  const login = await fetch(`${API_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@company.com', password: '123456' }),
  });

  if (!login.ok) {
    throw new Error(`admin login failed (HTTP ${login.status})`);
  }

  const { token } = await login.json();
  return token;
}

async function resolveSender(token) {
  if (process.env.DEMO_REPLY_FROM) return process.env.DEMO_REPLY_FROM;

  const ticketResponse = await fetch(`${API_URL}/api/tickets/${ticketId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!ticketResponse.ok) return 't1@company.com';

  const ticketData = await ticketResponse.json();
  const assignedId = ticketData.ticket?.assigned_to;
  if (!assignedId) return 't1@company.com';

  const directoryResponse = await fetch(`${API_URL}/api/users/directory`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!directoryResponse.ok) return 't1@company.com';

  const directory = await directoryResponse.json();
  const agent = (directory.users || []).find((user) => user.id === assignedId);
  return agent?.email || 't1@company.com';
}

async function triggerInbound(token) {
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
  const token = await adminLogin();
  const from = await resolveSender(token);

  const info = await smtp.sendMail({
    from,
    to,
    subject,
    text: body,
  });

  console.log(`Reply from ${from} sent to ${to}: ${info.messageId}`);
  await triggerInbound(token);
  console.log('Open the ticket to show the new public comment.');
})().catch((err) => {
  console.error('FAILED:', err.message);
  process.exit(1);
});
