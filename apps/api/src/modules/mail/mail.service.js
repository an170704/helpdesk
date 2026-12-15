const pool = require('../../config/db');
const AppError = require('../../utils/AppError');
const emailService = require('../email/email.service');

// The notifications table is the per-recipient mail store:
// ticket/system events land in it via notificationService.createMany,
// user-to-user mail lands in it via sendMessage below.
const FOLDERS = ['inbox', 'sent', 'archive', 'spam', 'trash'];
const MOVE_TARGETS = ['inbox', 'archive', 'spam', 'trash'];
const MAX_BODY = 10000;

async function folderCounts(userId) {
  const { rows } = await pool.query(
    `SELECT folder,
            count(*)::int AS total,
            count(*) FILTER (WHERE is_read = FALSE)::int AS unread
     FROM notifications
     WHERE user_id = $1
     GROUP BY folder`,
    [userId]
  );
  const starred = await pool.query(
    `SELECT count(*)::int AS total FROM notifications
     WHERE user_id = $1 AND is_starred = TRUE AND folder <> 'trash'`,
    [userId]
  );

  const counts = { starred: starred.rows[0].total };
  for (const folder of FOLDERS) counts[folder] = { total: 0, unread: 0 };
  for (const row of rows) counts[row.folder] = { total: row.total, unread: row.unread };

  // Trash lists one row per conversation, so count conversations there too.
  const trash = await pool.query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE unread)::int AS unread
     FROM (
       SELECT bool_or(NOT is_read) AS unread
       FROM notifications
       WHERE user_id = $1 AND folder = 'trash'
       GROUP BY COALESCE(thread_id, id)
     ) threads`,
    [userId]
  );
  counts.trash = { total: trash.rows[0].total, unread: trash.rows[0].unread };
  return counts;
}

// Trash shows one row per conversation, represented by its first message
// (the sender's original mail); opening the row still shows the whole thread.
async function listTrashThreads(userId, { q = '', unreadOnly = false, limit = 100 }) {
  const { rows } = await pool.query(
    `SELECT n.id, n.type, n.ticket_id, n.subject, n.message, n.is_read, n.is_starred,
            n.folder, n.thread_id, n.in_reply_to, n.recipient_ids, n.sender_id, n.created_at,
            s.full_name AS sender_name, s.email AS sender_email
     FROM notifications n
     LEFT JOIN users s ON s.id = n.sender_id
     WHERE n.user_id = $1 AND n.folder = 'trash'
     ORDER BY n.created_at ASC, n.id ASC`,
    [userId]
  );

  const needle = q.trim().toLowerCase();
  const threads = new Map();
  for (const row of rows) {
    const key = row.thread_id || row.id;
    let thread = threads.get(key);
    if (!thread) {
      thread = { ...row, thread_count: 0, thread_ids: [], is_read: true, is_starred: true, matches: false };
      threads.set(key, thread);
    }
    thread.thread_count += 1;
    thread.thread_ids.push(row.id);
    thread.is_read = thread.is_read && row.is_read;
    thread.is_starred = thread.is_starred && row.is_starred;
    if (
      !needle ||
      [row.subject, row.message, row.sender_name].some((value) =>
        String(value || '').toLowerCase().includes(needle)
      )
    ) {
      thread.matches = true;
    }
  }

  return [...threads.values()]
    .filter((thread) => thread.matches && (!unreadOnly || !thread.is_read))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at) || b.id - a.id)
    .slice(0, limit)
    .map(({ matches, ...thread }) => thread);
}

function collapseThreads(rows) {
  const threads = new Map();
  for (const row of rows) {
    const key = row.thread_id || row.id;
    let thread = threads.get(key);
    if (!thread) {
      // Rows are newest first, so the first row is the conversation preview.
      thread = { ...row, thread_count: 0, thread_ids: [], is_read: true, is_starred: true };
      threads.set(key, thread);
    }
    thread.thread_count += 1;
    thread.thread_ids.push(row.id);
    thread.is_read = thread.is_read && row.is_read;
    thread.is_starred = thread.is_starred && row.is_starred;
  }
  return [...threads.values()];
}

async function listMessages(userId, { folder = 'inbox', q = '', unreadOnly = false, limit = 100 }) {
  if (!FOLDERS.includes(folder) && folder !== 'starred') {
    throw new AppError(400, 'Invalid folder');
  }
  if (folder === 'trash') return listTrashThreads(userId, { q, unreadOnly, limit });

  const params = [userId];
  let where = 'n.user_id = $1';
  if (folder === 'starred') where += ` AND n.is_starred = TRUE AND n.folder <> 'trash'`;
  else where += ` AND n.folder = $${params.push(folder)}`;
  if (unreadOnly) where += ' AND n.is_read = FALSE';
  if (q) {
    const idx = params.push(`%${q}%`);
    where += ` AND (n.subject ILIKE $${idx} OR n.message ILIKE $${idx} OR s.full_name ILIKE $${idx})`;
  }

  const { rows } = await pool.query(
    `SELECT n.id, n.type, n.ticket_id, n.subject, n.message, n.is_read, n.is_starred,
            n.folder, n.thread_id, n.in_reply_to, n.recipient_ids, n.sender_id, n.created_at,
            s.full_name AS sender_name, s.email AS sender_email
     FROM notifications n
     LEFT JOIN users s ON s.id = n.sender_id
     WHERE ${where}
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT $${params.push(limit)}`,
    params
  );
  return collapseThreads(rows);
}

async function getMessage(userId, id) {
  const { rows } = await pool.query(
    `SELECT n.*, s.full_name AS sender_name, s.email AS sender_email,
            t.subject AS ticket_subject
     FROM notifications n
     LEFT JOIN users s ON s.id = n.sender_id
     LEFT JOIN tickets t ON t.id = n.ticket_id
     WHERE n.id = $1 AND n.user_id = $2`,
    [id, userId]
  );
  const message = rows[0];
  if (!message) throw new AppError(404, 'Message not found');

  const lookup = async (ids) =>
    ids?.length
      ? (
          await pool.query(
            'SELECT id, full_name, email FROM users WHERE id = ANY($1::int[]) ORDER BY full_name',
            [ids]
          )
        ).rows
      : [];

  const recipients = await lookup(message.recipient_ids);
  const ccRecipients = await lookup(message.cc_ids);
  // BCC stays hidden from everyone except the sender's own copy
  const bccRecipients = message.sender_id === userId ? await lookup(message.bcc_ids) : [];

  return { ...message, recipients, ccRecipients, bccRecipients };
}

function idList(value) {
  return [...new Set((Array.isArray(value) ? value : []).map(Number).filter(Number.isInteger))];
}

// Gmail-style conversation: every message of the thread owned by this user,
// oldest first; opening the conversation marks it read.
async function getThread(userId, id) {
  const { rows: own } = await pool.query(
    'SELECT id, thread_id FROM notifications WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  if (!own.length) throw new AppError(404, 'Message not found');
  const key = own[0].thread_id || own[0].id;

  const { rows } = await pool.query(
    `SELECT n.id, n.type, n.ticket_id, n.subject, n.message, n.is_read, n.is_starred, n.folder,
            n.sender_id, n.created_at, n.recipient_ids, n.cc_ids, n.bcc_ids, n.thread_id,
            s.full_name AS sender_name, s.email AS sender_email
     FROM notifications n
     LEFT JOIN users s ON s.id = n.sender_id
     WHERE n.user_id = $1 AND (n.thread_id = $2 OR n.id = $2)
     ORDER BY n.created_at ASC, n.id ASC`,
    [userId, key]
  );

  const { rowCount } = await pool.query(
    `UPDATE notifications SET is_read = TRUE
     WHERE user_id = $1 AND (thread_id = $2 OR id = $2) AND is_read = FALSE`,
    [userId, key]
  );

  return { messages: rows, markedRead: rowCount };
}

async function sendMessage(userId, { to, cc, bcc, subject, body, threadId, inReplyTo }) {
  const recipientIds = idList(to);
  const ccIds = idList(cc).filter((id) => !recipientIds.includes(id));
  const bccIds = idList(bcc).filter((id) => !recipientIds.includes(id) && !ccIds.includes(id));
  const allIds = [...recipientIds, ...ccIds, ...bccIds];
  if (!recipientIds.length) throw new AppError(400, 'Choose at least one recipient');
  if (allIds.includes(userId)) throw new AppError(400, 'You cannot send mail to yourself');

  const { rows: recipients } = await pool.query(
    'SELECT id, email, full_name FROM users WHERE id = ANY($1::int[]) AND is_active = TRUE',
    [allIds]
  );
  if (recipients.length !== allIds.length) throw new AppError(400, 'Unknown recipient');
  const recipientById = new Map(recipients.map((user) => [user.id, user]));
  const senderResult = await pool.query(
    'SELECT full_name, email FROM users WHERE id = $1',
    [userId]
  );
  const sender = senderResult.rows[0] || null;

  const mailSubject = String(subject || '').trim();
  const mailBody = String(body || '').trim();
  if (!mailSubject) throw new AppError(400, 'Subject is required');
  if (mailSubject.length > 255) throw new AppError(400, 'Subject must not exceed 255 characters');
  if (!mailBody) throw new AppError(400, 'Message body is required');
  if (mailBody.length > MAX_BODY) throw new AppError(400, `Body must not exceed ${MAX_BODY} characters`);

  let thread = null;
  if (threadId != null) {
    // threadId may be the thread key (the id of another user's copy of the
    // first message), so match any message of the thread owned by this user.
    const { rows } = await pool.query(
      `SELECT thread_id, id FROM notifications
       WHERE user_id = $2 AND (id = $1 OR thread_id = $1)
       ORDER BY id LIMIT 1`,
      [threadId, userId]
    );
    if (!rows.length) throw new AppError(404, 'Conversation not found');
    thread = rows[0].thread_id || rows[0].id;
  }
  let replyTo = null;
  if (inReplyTo != null) {
    replyTo = Number(inReplyTo);
    const { rows } = await pool.query(
      'SELECT id FROM notifications WHERE id = $1 AND user_id = $2',
      [replyTo, userId]
    );
    if (!rows.length) throw new AppError(400, 'Original message not found');
  }

  const inserted = await pool.query(
    `INSERT INTO notifications
       (user_id, type, message, sender_id, subject, recipient_ids, cc_ids, bcc_ids, folder, is_read, thread_id, in_reply_to)
     SELECT unnest($1::int[]), 'mail', $2, $3, $4, $5::int[], $6::int[], $7::int[], 'inbox', FALSE, $8, $9
     RETURNING id, user_id`,
    [allIds, mailBody, userId, mailSubject, recipientIds, ccIds, bccIds, thread, replyTo]
  );
  if (!thread) thread = inserted.rows[0].id;
  if (!inserted.rows[0].thread_id) {
    await pool.query('UPDATE notifications SET thread_id = $1 WHERE id = ANY($2::int[])', [
      thread,
      inserted.rows.map((r) => r.id),
    ]);
  }

  const { rows: sent } = await pool.query(
    `INSERT INTO notifications
       (user_id, type, message, sender_id, subject, recipient_ids, cc_ids, bcc_ids, folder, is_read, thread_id, in_reply_to)
     VALUES ($1, 'mail', $2, $1, $3, $4, $5, $6, 'sent', TRUE, $7, $8)
     RETURNING id, thread_id`,
    [userId, mailBody, mailSubject, recipientIds, ccIds, bccIds, thread, replyTo]
  );

  // Also deliver the message to each recipient's real mailbox through the
  // outbox/SMTP pipeline (Mailpit in the demo), not only the in-app inbox.
  try {
    for (const row of inserted.rows) {
      const recipient = recipientById.get(row.user_id);
      if (!recipient?.email) continue;
      await emailService.enqueueUserMail({
        notificationId: row.id,
        to: recipient.email,
        subject: mailSubject,
        text: mailBody,
        replyTo: sender?.email || null,
        senderName: sender?.full_name || null,
        senderEmail: sender?.email || null,
      });
    }
  } catch (err) {
    console.error('Mail email delivery failed:', err.message);
  }

  return sent[0];
}

async function updateMessage(userId, id, { folder, isRead, isStarred }) {
  const sets = [];
  const params = [id, userId];

  if (folder !== undefined) {
    if (!MOVE_TARGETS.includes(folder)) throw new AppError(400, 'Invalid folder');
    const current = await pool.query(
      'SELECT folder FROM notifications WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    if (!current.rows.length) throw new AppError(404, 'Message not found');
    // Sent copies stay in Sent when the conversation is archived/restored/moved.
    if (current.rows[0].folder !== 'sent') {
      sets.push(`folder = $${params.push(folder)}`);
    }
  }
  if (isRead !== undefined) {
    if (typeof isRead !== 'boolean') throw new AppError(400, 'isRead must be a boolean');
    sets.push(`is_read = $${params.push(isRead)}`);
  }
  if (isStarred !== undefined) {
    if (typeof isStarred !== 'boolean') throw new AppError(400, 'isStarred must be a boolean');
    sets.push(`is_starred = $${params.push(isStarred)}`);
  }
  if (!sets.length) return;

  const { rowCount } = await pool.query(
    `UPDATE notifications SET ${sets.join(', ')} WHERE id = $1 AND user_id = $2`,
    params
  );
  if (!rowCount) throw new AppError(404, 'Message not found');
}

async function deleteForever(userId, id) {
  const { rowCount } = await pool.query(
    `DELETE FROM notifications WHERE id = $1 AND user_id = $2 AND folder = 'trash'`,
    [id, userId]
  );
  if (!rowCount) throw new AppError(400, 'Only messages in Trash can be deleted forever');
}

module.exports = {
  FOLDERS,
  folderCounts,
  listMessages,
  getMessage,
  getThread,
  sendMessage,
  updateMessage,
  deleteForever,
};
