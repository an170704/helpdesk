const AppError = require('../../utils/AppError');
const mailService = require('./mail.service');

function validateId(id) {
  if (!/^\d+$/.test(id)) throw new AppError(400, 'Invalid ID');
}

async function getFolders(req, res) {
  res.json({ counts: await mailService.folderCounts(req.user.id) });
}

async function listMessages(req, res) {
  const folder = String(req.query.folder || 'inbox');
  const q = String(req.query.q || '').slice(0, 100);
  const unreadOnly = req.query.unread === 'true';
  const requested = Number(req.query.limit);
  const limit = Number.isInteger(requested) && requested > 0 ? Math.min(requested, 200) : 100;
  res.json({ messages: await mailService.listMessages(req.user.id, { folder, q, unreadOnly, limit }) });
}

async function getMessage(req, res) {
  validateId(req.params.id);
  res.json({ message: await mailService.getMessage(req.user.id, req.params.id) });
}

async function getThread(req, res) {
  validateId(req.params.id);
  res.json(await mailService.getThread(req.user.id, req.params.id));
}

async function sendMessage(req, res) {
  const message = await mailService.sendMessage(req.user.id, req.body || {});
  res.status(201).json({ message });
}

async function updateMessage(req, res) {
  validateId(req.params.id);
  const { folder, isRead, isStarred } = req.body || {};
  await mailService.updateMessage(req.user.id, req.params.id, { folder, isRead, isStarred });
  res.json({ message: 'Updated' });
}

async function deleteMessage(req, res) {
  validateId(req.params.id);
  await mailService.deleteForever(req.user.id, req.params.id);
  res.status(204).end();
}

module.exports = { getFolders, listMessages, getMessage, getThread, sendMessage, updateMessage, deleteMessage };
