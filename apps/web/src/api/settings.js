import api from './client'

export function getChatbotSettings() {
  return api.get('/settings/chatbot').then((res) => res.data.settings)
}

export function saveChatbotSettings(payload) {
  return api.put('/settings/chatbot', payload)
}

export function testChatbot(payload) {
  return api.post('/settings/chatbot/test', payload).then((res) => res.data)
}

export function uploadChatbotDocument(payload) {
  return api.post('/settings/chatbot/documents', payload).then((res) => res.data.document)
}

export function toggleChatbotDocument(id, isActive) {
  return api
    .patch(`/settings/chatbot/documents/${id}`, { is_active: isActive })
    .then((res) => res.data.document)
}

export function deleteChatbotDocument(id) {
  return api.delete(`/settings/chatbot/documents/${id}`)
}

export function getGeneralSettings() {
  return api.get('/settings/general').then((res) => res.data)
}

export function saveGeneralSettings(payload) {
  return api.put('/settings/general', payload).then((res) => res.data)
}

export function getEmailSettings() {
  return api.get('/settings/email').then((res) => res.data.email)
}

export function saveEmailSettings(payload) {
  return api.put('/settings/email', payload).then((res) => res.data.email)
}

export function sendTestEmail(to) {
  return api.post('/settings/email/test', { to }).then((res) => res.data)
}

export function getEmailOutbox(limit = 50) {
  return api.get('/settings/email/outbox', { params: { limit } }).then((res) => res.data.emails)
}

export function processEmailQueue() {
  return api.post('/settings/email/process').then((res) => res.data)
}

export function retryEmail(id) {
  return api.post(`/settings/email/outbox/${id}/retry`).then((res) => res.data.email)
}

export function getEmailOutboxItem(id) {
  return api.get(`/settings/email/outbox/${id}`).then((res) => res.data.email)
}

export function getEmailInbound(limit = 50) {
  return api.get('/settings/email/inbound', { params: { limit } }).then((res) => res.data.emails)
}

export function getEmailInboundItem(id) {
  return api.get(`/settings/email/inbound/${id}`).then((res) => res.data.email)
}

export function processEmailInbound() {
  return api.post('/settings/email/inbound/process').then((res) => res.data)
}

export function refreshExampleDue() {
  return api.post('/settings/demo/refresh-example-due').then((res) => res.data)
}

export function resetAgentLastAssigned() {
  return api.post('/settings/demo/reset-agent-last-assigned').then((res) => res.data)
}

export function resetTech1LastAssigned() {
  return api.post('/settings/demo/reset-tech1-last-assigned').then((res) => res.data)
}

export function resetTech4LastAssigned() {
  return api.post('/settings/demo/reset-tech4-last-assigned').then((res) => res.data)
}

export function createOverdueDemoTickets() {
  return api.post('/settings/demo/overdue-tickets').then((res) => res.data)
}

export function getDemoStatus() {
  return api.get('/settings/demo').then((res) => res.data)
}

export function setDemoTestMode(enabled) {
  return api.put('/settings/demo/test-mode', { enabled }).then((res) => res.data)
}
