const { Router } = require('express');
const { authenticate } = require('../../middlewares/auth');
const mailController = require('./mail.controller');

const router = Router();

router.use(authenticate);

router.get('/folders', mailController.getFolders);
router.get('/messages', mailController.listMessages);
router.post('/messages', mailController.sendMessage);
router.get('/messages/:id/thread', mailController.getThread);
router.get('/messages/:id', mailController.getMessage);
router.patch('/messages/:id', mailController.updateMessage);
router.delete('/messages/:id', mailController.deleteMessage);

module.exports = router;
