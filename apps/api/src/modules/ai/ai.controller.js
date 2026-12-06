const AppError = require('../../utils/AppError');
const aiService = require('./ai.service');

async function suggestCategory(req, res) {
  const body = req.body || {};
  const description = String(body.description || '').trim();
  if (!description) throw new AppError(400, 'description is required');
  if (description.length > 20000) throw new AppError(400, 'description is too long');

  const subject = String(body.subject || '').slice(0, 255);
  res.json(await aiService.suggestCategory({ subject, description }));
}

module.exports = { suggestCategory };
