// Sends a demo reply through Mailpit SMTP so the inbound pipeline can pick it up.
// Usage:
//   node tools/send-demo-reply.js 112 "Confirmed, the issue is resolved."
//   node tools/send-demo-reply.js reply+112@hurtdesk.local "Confirmed, the issue is resolved."
//
// The sender is admin@company.com; use it only for tickets where the admin is a
// participant (for example, the Overdue demo tickets created by the admin).

const nodemailer = require('../apps/api/node_modules/nodemailer');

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

smtp
  .sendMail({
    from: 'admin@company.com',
    to,
    subject,
    text: body,
  })
  .then((info) => {
    console.log(`Reply sent to ${to}: ${info.messageId}`);
    console.log('Now click "Poll inbox now" in Settings -> Email notifications.');
  })
  .catch((err) => {
    console.error('FAILED:', err.message);
    process.exit(1);
  });
