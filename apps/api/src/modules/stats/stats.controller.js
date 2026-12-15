const statsService = require('./stats.service');

async function getStats(req, res) {
  const stats = await statsService.getStats({ range: req.query.range });
  res.json({ stats });
}

async function getMyStats(req, res) {
  const stats = await statsService.getMyStats(req.user.id);
  res.json({ stats });
}

async function getFeedbackList(req, res) {
  const feedback = await statsService.getFeedbackList();
  res.json({ feedback });
}

module.exports = { getStats, getMyStats, getFeedbackList };
