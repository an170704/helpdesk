import api from './client'

export function getMailFolders() {
  return api.get('/mail/folders').then((res) => res.data.counts)
}

export function getMailMessages(params) {
  return api.get('/mail/messages', { params }).then((res) => res.data.messages)
}

export function getMailMessage(id) {
  return api.get(`/mail/messages/${id}`).then((res) => res.data.message)
}

export function getMailThread(id) {
  return api.get(`/mail/messages/${id}/thread`).then((res) => res.data)
}

export function sendMail(payload) {
  return api.post('/mail/messages', payload).then((res) => res.data.message)
}

export function updateMailMessage(id, payload) {
  return api.patch(`/mail/messages/${id}`, payload)
}

export function deleteMailMessageForever(id) {
  return api.delete(`/mail/messages/${id}`)
}
