const pool = require('../../config/db');
const AppError = require('../../utils/AppError');
const emailService = require('../email/email.service');

async function createMany(userIds, { type, ticketId, message, subject, senderId }) {
  const ids = userIds.filter((id) => id != null);
  if (!ids.length) return;

  try {
    let mailSubject = subject || null;
    if (!mailSubject && ticketId) {
      const { rows: ticketRows } = await pool.query('SELECT subject FROM tickets WHERE id = $1', [ticketId]);
      mailSubject = ticketRows[0]?.subject || null;
    }
    if (!mailSubject) mailSubject = type.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

    const { rows } = await pool.query(
      `INSERT INTO notifications (user_id, type, ticket_id, message, sender_id, subject, recipient_ids)
       SELECT unnest($1::int[]), $2, $3, $4, $5, $6, $1::int[]
       RETURNING id, user_id`,
      [ids, type, ticketId, message, senderId || null, mailSubject]
    );

    const recipientIds = [...new Set(rows.map((row) => row.user_id))];
    const users = (
      await pool.query(
        'SELECT id, email FROM users WHERE id = ANY($1::int[])',
        [recipientIds]
      )
    ).rows;
    const emailById = new Map(users.map((user) => [user.id, user.email]));

    await emailService.enqueueMany(
      rows.map((row) => ({
        notificationId: row.id,
        ticketId,
        email: emailById.get(row.user_id),
        message,
      }))
    );
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
}

async function getAdminIds(excludeId) {
  const params = [];
  let where = `role = 'admin' AND is_active = TRUE`;
  if (excludeId != null) {
    where += ' AND id <> $1';
    params.push(excludeId);
  }
  const { rows } = await pool.query(`SELECT id FROM users WHERE ${where}`, params);
  return rows.map((r) => r.id);
}

async function notifyAdmins(actorId, { type, ticketId, message }) {
  const ids = await getAdminIds(actorId);
  await createMany(ids, { type, ticketId, message });
}

async function findForUser(userId) {
  const { rows } = await pool.query(
    `SELECT id, type, ticket_id, message, is_read, created_at
     FROM notifications
     WHERE user_id = $1
     ORDER BY created_at DESC, id DESC
     LIMIT 30`,
    [userId]
  );

  const { rows: countRows } = await pool.query(
    'SELECT count(*)::int AS unread FROM notifications WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );

  return { notifications: rows, unread: countRows[0].unread };
}

// Inbox view: messages joined with ticket subjects, grouped client-side into threads
async function findInbox(userId) {
  const { rows } = await pool.query(
    `SELECT n.id, n.type, n.ticket_id, n.message, n.is_read, n.created_at,
            t.subject AS ticket_subject
     FROM notifications n
     LEFT JOIN tickets t ON t.id = n.ticket_id
     WHERE n.user_id = $1
     ORDER BY n.created_at DESC, n.id DESC
     LIMIT 200`,
    [userId]
  );

  return { messages: rows, unread: await getUnreadCount(userId) };
}

async function getUnreadCount(userId) {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS unread FROM notifications
     WHERE user_id = $1 AND is_read = FALSE AND folder = 'inbox'`,
    [userId]
  );
  return rows[0].unread;
}

async function markThreadRead(userId, ticketId) {
  await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND ticket_id = $2 AND is_read = FALSE',
    [userId, ticketId]
  );
}

async function markRead(id, userId) {
  const { rowCount } = await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  if (rowCount === 0) {
    throw new Error('Notification not found');
  }
}

async function markAllRead(userId) {
  await pool.query(
    'UPDATE notifications SET is_read = TRUE WHERE user_id = $1 AND is_read = FALSE',
    [userId]
  );
}

async function remove(id, userId) {
  const { rowCount } = await pool.query(
    'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
    [id, userId]
  );
  if (rowCount === 0) {
    throw new AppError(404, 'Notification not found');
  }
}

async function removeAll(userId) {
  await pool.query('DELETE FROM notifications WHERE user_id = $1', [userId]);
}

module.exports = {
  createMany,
  getAdminIds,
  notifyAdmins,
  findForUser,
  findInbox,
  getUnreadCount,
  markThreadRead,
  markRead,
  markAllRead,
  remove,
  removeAll,
};
