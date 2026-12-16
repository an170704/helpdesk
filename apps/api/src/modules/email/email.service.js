const crypto = require('crypto');
const nodemailer = require('nodemailer');
const pool = require('../../config/db');
const settingService = require('../settings/setting.service');

const MAX_ATTEMPTS = 3;
let outboxRunning = false;

function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getBaseUrl() {
  return (process.env.APP_URL || 'http://localhost:5173').replace(/\/+$/, '');
}

function buildMessageId() {
  return `<${crypto.randomUUID()}@hurtdesk.local>`;
}

function buildReplyTo(ticketId) {
  return `reply+${ticketId}@hurtdesk.local`;
}

function buildEmail({ ticket, message }) {
  const baseUrl = getBaseUrl();
  const ticketLabel = ticket ? `Ticket #${ticket.id}` : 'HurtDesk notification';
  const subject = ticket
    ? `[HurtDesk] ${ticketLabel}: ${ticket.subject}`
    : '[HurtDesk] Notification';
  const link = ticket ? `${baseUrl}/tickets/${ticket.id}` : '';
  const safeMessage = escapeHtml(message);
  const safeTicket = ticket ? escapeHtml(ticket.subject) : '';

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f4f2fb;font-family:Segoe UI,Arial,sans-serif;color:#221d3b">
    <div style="max-width:560px;margin:24px auto;background:#fff;border:1px solid #e8e4f4;border-radius:16px;overflow:hidden">
      <div style="padding:18px 22px;background:#2563eb;color:#fff">
        <strong style="font-size:18px">HurtDesk</strong>
        <div style="font-size:12px;opacity:.85">Internal support</div>
      </div>
      <div style="padding:22px">
        <h2 style="margin:0 0 8px;font-size:18px">${ticket ? `Update on ${escapeHtml(ticketLabel)}` : 'HurtDesk notification'}</h2>
        ${ticket ? `<p style="margin:0 0 12px;color:#7a7592">${safeTicket}</p>` : ''}
        <p style="margin:0 0 18px;line-height:1.55">${safeMessage}</p>
        ${link ? `<p style="margin:0 0 18px"><a href="${link}" style="background:#2563eb;color:#fff;text-decoration:none;padding:10px 16px;border-radius:9px;display:inline-block">Open ticket</a></p>` : ''}
        <p style="margin:18px 0 0;color:#7a7592;font-size:12px">${ticket ? 'Reply to this email to add a comment to the ticket.<br/>' : ''}This is an automated message from HurtDesk.</p>
      </div>
    </div>
  </body>
</html>`;

  const text = `${ticketLabel}\n\n${message}${link ? `\n\nOpen ticket: ${link}` : ''}${ticket ? '\n\nReply to this email to add a comment to the ticket.' : ''}\n\n— HurtDesk`;

  return { subject, html, text };
}

function buildUserMail({ text, senderName, senderEmail }) {
  const safeText = escapeHtml(text).replace(/\r?\n/g, '<br/>');
  const senderLine =
    senderName || senderEmail
      ? `<p style="margin:18px 0 0;color:#7a7592;font-size:12px">Sent by ${escapeHtml(
          senderName || senderEmail
        )}${senderName && senderEmail ? ` &lt;${escapeHtml(senderEmail)}&gt;` : ''}</p>`
      : '';

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f4f2fb;font-family:Segoe UI,Arial,sans-serif;color:#221d3b">
    <div style="max-width:560px;margin:24px auto;background:#fff;border:1px solid #e8e4f4;border-radius:16px;overflow:hidden">
      <div style="padding:18px 22px;background:#2563eb;color:#fff">
        <strong style="font-size:18px">HurtDesk</strong>
        <div style="font-size:12px;opacity:.85">Internal support</div>
      </div>
      <div style="padding:22px">
        <p style="margin:0 0 18px;line-height:1.55">${safeText}</p>
        ${senderLine}
      </div>
    </div>
  </body>
</html>`;

  const textBody = `${text}${
    senderName || senderEmail
      ? `\n\nSent by ${senderName || senderEmail}${
          senderName && senderEmail ? ` <${senderEmail}>` : ''
        }`
      : ''
  }`;
  return { html, text: textBody };
}

async function enqueueUserMail({
  notificationId,
  to,
  subject,
  text,
  replyTo,
  senderName,
  senderEmail,
}) {
  const config = await settingService.getEmailConfig();
  if (!config.enabled || !config.host || !to || !subject || !text) return null;

  const content = buildUserMail({ text, senderName, senderEmail });
  const messageId = buildMessageId();
  const { rows } = await pool.query(
    `INSERT INTO email_outbox
       (notification_id, to_email, subject, html, text_body, reply_to, message_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      notificationId || null,
      to,
      subject,
      content.html,
      content.text,
      replyTo || null,
      messageId,
    ]
  );

  setImmediate(() => {
    processOutbox().catch((err) => {
      console.error('Email immediate send failed:', err.message);
    });
  });

  return rows[0];
}

async function createTransport(config) {
  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: false,
    ...(config.user ? { auth: { user: config.user, pass: config.password } } : {}),
  });
}

async function enqueueMany(items) {
  const config = await settingService.getEmailConfig();
  if (!config.enabled || !config.host || !items.length) return [];

  const ticketIds = [...new Set(items.map((item) => item.ticketId).filter(Boolean))];
  const tickets = ticketIds.length
    ? (
        await pool.query(
          'SELECT id, subject FROM tickets WHERE id = ANY($1::int[])',
          [ticketIds]
        )
      ).rows
    : [];
  const ticketById = new Map(tickets.map((ticket) => [ticket.id, ticket]));

  const created = [];
  for (const item of items) {
    if (!item.email) continue;
    const ticket = item.ticketId ? ticketById.get(item.ticketId) : null;
    const content = buildEmail({ ticket, message: item.message });
    const messageId = buildMessageId();
    const replyTo = ticket ? buildReplyTo(ticket.id) : null;

    const { rows } = await pool.query(
      `INSERT INTO email_outbox
         (notification_id, ticket_id, to_email, subject, html, text_body, reply_to, message_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        item.notificationId || null,
        item.ticketId || null,
        item.email,
        content.subject,
        content.html,
        content.text,
        replyTo,
        messageId,
      ]
    );
    created.push(rows[0]);
  }

  if (created.length) {
    setImmediate(() => {
      processOutbox().catch((err) => {
        console.error('Email immediate send failed:', err.message);
      });
    });
  }

  return created;
}

async function processOutbox(limit = 20) {
  if (outboxRunning) return { sent: 0, failed: 0, skipped: true };
  outboxRunning = true;

  try {
    const config = await settingService.getEmailConfig();
    if (!config.enabled || !config.host) return { sent: 0, failed: 0, skipped: true };

    const { rows } = await pool.query(
      `SELECT *
       FROM email_outbox
       WHERE status IN ('pending', 'failed') AND attempts < $1
       ORDER BY created_at ASC, id ASC
       LIMIT $2`,
      [MAX_ATTEMPTS, limit]
    );

    if (!rows.length) return { sent: 0, failed: 0 };

    const transport = await createTransport(config);
    let sent = 0;
    let failed = 0;

    for (const email of rows) {
      try {
        await transport.sendMail({
          from: config.from,
          to: email.to_email,
          ...(email.reply_to ? { replyTo: email.reply_to } : {}),
          subject: email.subject,
          html: email.html,
          text: email.text_body,
          messageId: email.message_id,
        });
        await pool.query(
          `UPDATE email_outbox
           SET status = 'sent', attempts = attempts + 1, sent_at = now(), last_error = NULL
           WHERE id = $1`,
          [email.id]
        );
        sent += 1;
      } catch (err) {
        await pool.query(
          `UPDATE email_outbox
           SET status = 'failed', attempts = attempts + 1, last_error = $2
           WHERE id = $1`,
          [email.id, String(err.message || 'Send failed').slice(0, 500)]
        );
        failed += 1;
      }
    }

    transport.close();
    return { sent, failed };
  } finally {
    outboxRunning = false;
  }
}

async function sendTestEmail({ to }) {
  const config = await settingService.getEmailConfig();
  if (!config.enabled) throw new Error('Email notifications are disabled');
  if (!config.host) throw new Error('SMTP host is not configured');

  const recipient = String(to || config.from || '').trim();
  if (!recipient) throw new Error('A recipient is required');

  const content = buildEmail({
    ticket: null,
    message: 'This is a test email from HurtDesk. SMTP is configured correctly.',
  });
  const transport = await createTransport(config);
  await transport.sendMail({
    from: config.from,
    to: recipient,
    subject: '[HurtDesk] SMTP test',
    html: content.html,
    text: content.text,
    messageId: buildMessageId(),
  });
  transport.close();
  return { to: recipient };
}

async function listOutbox(limit = 50) {
  const { rows } = await pool.query(
    `SELECT id, notification_id, ticket_id, to_email, subject, status,
            attempts, last_error, created_at, sent_at
     FROM email_outbox
     ORDER BY created_at DESC, id DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

async function getOutboxEmail(id) {
  const { rows } = await pool.query('SELECT * FROM email_outbox WHERE id = $1', [id]);
  return rows[0] || null;
}

async function retryEmail(id) {
  const { rows } = await pool.query(
    `UPDATE email_outbox
     SET status = 'pending', attempts = 0, last_error = NULL
     WHERE id = $1
     RETURNING id, status`,
    [id]
  );
  return rows[0] || null;
}

module.exports = {
  enqueueMany,
  enqueueUserMail,
  processOutbox,
  sendTestEmail,
  listOutbox,
  getOutboxEmail,
  retryEmail,
  buildReplyTo,
};
