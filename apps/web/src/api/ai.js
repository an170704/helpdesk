import api from './client'

export function suggestCategory(payload, config = {}) {
  return api.post('/ai/suggest-category', payload, config).then((res) => res.data)
}
