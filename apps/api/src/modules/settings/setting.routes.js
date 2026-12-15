const { Router } = require('express');
const { authenticate, requireRole } = require('../../middlewares/auth');
const settingController = require('./setting.controller');

const router = Router();

router.use(authenticate);
router.use(requireRole('admin'));

router.get('/chatbot', settingController.getChatbot);
router.put('/chatbot', settingController.updateChatbot);
router.post('/chatbot/test', settingController.testChatbot);
router.post('/chatbot/documents', settingController.createChatbotDocument);
router.patch('/chatbot/documents/:id', settingController.updateChatbotDocument);
router.delete('/chatbot/documents/:id', settingController.deleteChatbotDocument);
router.get('/general', settingController.getGeneral);
router.put('/general', settingController.updateGeneral);
router.get('/email', settingController.getEmail);
router.put('/email', settingController.updateEmail);
router.post('/email/test', settingController.testEmail);
router.get('/email/outbox', settingController.listEmailOutbox);
router.get('/email/outbox/:id', settingController.getEmailOutboxItem);
router.post('/email/process', settingController.processEmailQueue);
router.post('/email/outbox/:id/retry', settingController.retryEmail);
router.get('/email/inbound', settingController.listEmailInbound);
router.get('/email/inbound/:id', settingController.getEmailInboundItem);
router.post('/email/inbound/process', settingController.processEmailInbound);
router.post('/demo/refresh-example-due', settingController.refreshExampleDue);
router.post('/demo/reset-agent-last-assigned', settingController.resetAgentLastAssigned);
router.post('/demo/reset-tech1-last-assigned', settingController.resetTech1LastAssigned);
router.post('/demo/reset-tech4-last-assigned', settingController.resetTech4LastAssigned);
router.post('/demo/overdue-tickets', settingController.createOverdueDemoTickets);
router.get('/demo', settingController.getDemoStatus);
router.put('/demo/test-mode', settingController.setDemoTestMode);

module.exports = router;
