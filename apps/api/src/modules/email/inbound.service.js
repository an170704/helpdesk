const pool = require('../../config/db');
const settingService = require('../settings/setting.service');
const commentService = require('../comments/comment.service');
const ticketService = require('../tickets/ticket.service');
const notificationService = require('../notifications/notification.service');
const groupService = require('../groups/group.service');

const REPLY_ADDRESS_RE = /^reply\+(\d+)@/i;
const SUBJECT_TICKET_RE = /\[HurtDesk\]\s*Ticket #(\d+):/i;
const MAX_BODY_LENGTH = 5000;

function normalizeAddress(value) {
  return String(value || '').trim().toLowerCase();
}

function normalizeMessageId(value) {
  return String(value || '').trim().replace(/^<|>$/g, '');
}

function headerValue(headers, name) {
  if (!headers || typeof headers !== 'object') return '';
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
  if (!key) return '';
  const value = headers[key];
  return Array.isArray(value) ? String(value[0] || '') : String(value || '');
}

function recipientAddresses(message) {
  const addresses = [];
  for (const list of [message.To, message.Cc]) {
    for (const entry of list || []) {
      if (entry?.Address) addresses.push(entry.Address);
    }
  }
  for (const name of ['Delivered-To', 'X-Original-To', 'Envelope-To']) {
    const value = headerValue(message.Headers, name);
    if (value) addresses.push(value);
  }
  return addresses;
}

function htmlToText(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

// Keep only the new part of a reply: drop quoted lines and "On ... wrote:" blocks
function stripQuotedReply(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const kept = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^>/.test(trimmed)) break;
    if (/^On .+wrote:$/i.test(trimmed)) break;
    if (/^-{2,}\s*Original Message/i.test(trimmed)) break;
    if (/^From:\s.+/i.test(trimmed) && kept.length && /^-{5,}/.test(kept[kept.length - 1].trim())) break;
    kept.push(line);
  }
  return kept.join('\n').trim();
}

async function findTicketId(message) {
  // 1. Dedicated reply address: reply+<ticketId>@hurtdesk.local
  for (const address of recipientAddresses(message)) {
    const match = normalizeAddress(address).match(REPLY_ADDRESS_RE);
    if (match) return Number(match[1]);
  }

  // 2. In-Reply-To points at one of our outbound Message-IDs (when headers are exposed)
  const inReplyTo = normalizeMessageId(headerValue(message.Headers, 'In-Reply-To'));
  if (inReplyTo) {
    const { rows } = await pool.query(
      `SELECT ticket_id FROM email_outbox
       WHERE trim(both '<>' from message_id) = $1 AND ticket_id IS NOT NULL`,
      [inReplyTo]
    );
    if (rows.length) return rows[0].ticket_id;
  }

  // 3. Fallback: subject still carries the ticket label (Mailpit hides raw headers,
  //    but replies keep the "Re: [HurtDesk] Ticket #<id>: ..." subject)
  const subjectMatch = String(message.Subject || '').match(SUBJECT_TICKET_RE);
  if (subjectMatch) return Number(subjectMatch[1]);

  return null;
}

async function isSystemMessage(message, config) {
  const from = normalizeAddress(message.From?.Address);
  if (!from) return true;
  if (from === normalizeAddress(config.from)) return true;
  if (REPLY_ADDRESS_RE.test(from)) return true;

  const messageId = normalizeMessageId(message.MessageID);
  if (messageId) {
    const { rows } = await pool.query(
      `SELECT id FROM email_outbox WHERE trim(both '<>' from message_id) = $1`,
      [messageId]
    );
    if (rows.length) return true;
  }
  return false;
}

// Mirrors the public-comment notification rules from the comment controller
async function notifyReplyParticipants(ticket, authorId) {
  const recipients = new Set(
    [ticket.created_by, ticket.assigned_to].filter((id) => id && id !== authorId)
  );

  if (!ticket.assigned_to && ticket.group_id) {
    const memberIds = await groupService.findMemberIds(ticket.group_id);
    for (const memberId of memberIds) {
      if (memberId !== authorId) recipients.add(memberId);
    }
  } else if (!ticket.assigned_to) {
    const adminIds = await notificationService.getAdminIds(authorId);
    for (const adminId of adminIds) recipients.add(adminId);
  }

  await notificationService.createMany([...recipients], {
    type: 'comment',
    ticketId: ticket.id,
    message: `New reply on ticket #${ticket.id}: ${ticket.subject}`,
  });
}

// Returns { status, reason?, ticketId?, commentId?, body? }
async function handleInboundMessage(message, config) {
  if (await isSystemMessage(message, config)) {
    return { status: 'ignored', reason: 'System or outbound message' };
  }

  const ticketId = await findTicketId(message);
  if (!ticketId) {
    return { status: 'ignored', reason: 'No matching ticket' };
  }

  const { rows: ticketRows } = await pool.query(
    'SELECT id, subject, status, created_by, assigned_to, group_id FROM tickets WHERE id = $1',
    [ticketId]
  );
  const ticket = ticketRows[0];
  if (!ticket) {
    return { status: 'ignored', reason: `Ticket #${ticketId} not found`, ticketId };
  }

  const fromEmail = normalizeAddress(message.From?.Address);
  const { rows: userRows } = await pool.query(
    'SELECT id, role FROM users WHERE lower(email) = $1',
    [fromEmail]
  );
  const sender = userRows[0];
  if (!sender) {
    return { status: 'rejected', reason: 'Unknown sender', ticketId };
  }

  const allowed =
    sender.role === 'admin' || ticket.created_by === sender.id || ticket.assigned_to === sender.id;
  if (!allowed) {
    return { status: 'rejected', reason: 'Sender is not a participant of this ticket', ticketId };
  }

  if (ticket.status === 'closed') {
    return { status: 'rejected', reason: 'Ticket is closed', ticketId };
  }
  if (ticket.status === 'resolved') {
    const canReopen = sender.role === 'admin' || ticket.created_by === sender.id;
    if (!canReopen) {
      return {
        status: 'rejected',
        reason: 'Ticket is resolved; only the requester or an admin can reopen it',
        ticketId,
      };
    }
    try {
      await ticketService.reopenTicket({
        ticketId,
        actorId: sender.id,
        actorRole: sender.role,
      });
    } catch (err) {
      return { status: 'rejected', reason: err.message || 'Could not reopen ticket', ticketId };
    }
  }

  const rawBody = message.Text && message.Text.trim() ? message.Text : htmlToText(message.HTML);
  const body = stripQuotedReply(rawBody).slice(0, MAX_BODY_LENGTH);
  if (!body) {
    return { status: 'rejected', reason: 'Empty reply after removing quoted text', ticketId };
  }

  const comment = await commentService.create({
    ticketId,
    authorId: sender.id,
    body,
    isInternal: false,
  });

  await pool.query(
    `INSERT INTO ticket_history (ticket_id, actor_id, action, note)
     VALUES ($1, $2, 'email_reply', 'Comment added via email reply')`,
    [ticketId, sender.id]
  );

  await notifyReplyParticipants(ticket, sender.id);

  return { status: 'processed', ticketId, commentId: comment.id, body };
}

async function fetchJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Mailpit API responded ${res.status}`);
  return res.json();
}

async function processInbound(limit = 50) {
  const config = await settingService.getEmailConfig();
  if (!config.inboundEnabled || !config.mailpitUrl) {
    return { processed: 0, rejected: 0, ignored: 0, skipped: true };
  }

  const baseUrl = config.mailpitUrl.replace(/\/+$/, '');
  const listing = await fetchJson(`${baseUrl}/api/v1/messages?limit=${limit}`);
  const messages = listing.messages || [];

  let processed = 0;
  let rejected = 0;
  let ignored = 0;

  for (const summary of messages) {
    const externalId = String(summary.ID || '');
    if (!externalId) continue;

    const seen = await pool.query('SELECT id FROM email_inbound WHERE external_id = $1', [externalId]);
    if (seen.rows.length) continue;

    const message = await fetchJson(`${baseUrl}/api/v1/message/${encodeURIComponent(externalId)}`);
    const result = await handleInboundMessage(message, config);

    const { rows } = await pool.query(
      `INSERT INTO email_inbound
         (external_id, message_id, from_email, subject, ticket_id, comment_id, status, reason, body, received_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (external_id) DO NOTHING
       RETURNING id`,
      [
        externalId,
        String(message.MessageID || '').slice(0, 255) || null,
        normalizeAddress(message.From?.Address).slice(0, 255),
        String(message.Subject || '').slice(0, 500),
        result.ticketId || null,
        result.commentId || null,
        result.status,
        result.reason || null,
        result.body || null,
        message.Date ? new Date(message.Date) : new Date(),
      ]
    );
    if (!rows.length) continue; // processed concurrently

    if (result.status === 'processed') processed += 1;
    else if (result.status === 'rejected') rejected += 1;
    else ignored += 1;
  }

  return { processed, rejected, ignored };
}

async function listInbound(limit = 50) {
  const { rows } = await pool.query(
    `SELECT i.id, i.from_email, i.subject, i.ticket_id, i.comment_id, i.status,
            i.reason, i.created_at, i.received_at, t.subject AS ticket_subject
     FROM email_inbound i
     LEFT JOIN tickets t ON t.id = i.ticket_id
     ORDER BY i.created_at DESC, i.id DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
}

async function getInboundEmail(id) {
  const { rows } = await pool.query(
    `SELECT i.*, t.subject AS ticket_subject
     FROM email_inbound i
     LEFT JOIN tickets t ON t.id = i.ticket_id
     WHERE i.id = $1`,
    [id]
  );
  return rows[0] || null;
}

module.exports = {
  processInbound,
  listInbound,
  getInboundEmail,
  handleInboundMessage,
  stripQuotedReply,
};
