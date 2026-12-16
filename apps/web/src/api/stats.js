import api from './client'

export function getStats(range = 'all') {
  const params = range && range !== 'all' ? { range } : {}
  return api.get('/stats', { params }).then((res) => res.data.stats)
}

export function getMyStats() {
  return api.get('/stats/me').then((res) => res.data.stats)
}

export function getFeedbackList() {
  return api.get('/stats/feedback').then((res) => res.data.feedback)
}

export function getMissedDeadlines() {
  return api.get('/stats/missed-deadlines').then((res) => res.data.deadlines)
}
