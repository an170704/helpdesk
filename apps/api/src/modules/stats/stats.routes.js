const { Router } = require('express');
const { authenticate, requireRole } = require('../../middlewares/auth');
const statsController = require('./stats.controller');

const router = Router();

router.use(authenticate);

router.get('/me', requireRole('technician'), statsController.getMyStats);
router.get('/feedback', requireRole('admin'), statsController.getFeedbackList);
router.get('/missed-deadlines', requireRole('admin'), statsController.getMissedDeadlines);
router.get('/', requireRole('admin'), statsController.getStats);

module.exports = router;
