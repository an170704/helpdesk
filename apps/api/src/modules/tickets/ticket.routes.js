const { Router } = require('express');
const { authenticate, requireRole } = require('../../middlewares/auth');
const ticketController = require('./ticket.controller');

const router = Router();

router.use(authenticate);

router.post('/', ticketController.createTicket);
router.get('/', ticketController.listTickets);
router.get('/:id', ticketController.getTicket);
router.get('/:id/history', ticketController.listHistory);
router.post('/escalate-overdue', requireRole('admin'), ticketController.escalateOverdue);
router.patch('/:id/status', requireRole('admin', 'technician'), ticketController.updateStatus);
router.post('/:id/reopen-request', requireRole('user', 'admin'), ticketController.requestReopen);
router.post('/:id/reopen', requireRole('admin'), ticketController.reopenTicket);
router.patch('/:id/resolution', requireRole('admin', 'technician'), ticketController.saveResolution);
router.patch('/:id/priority', requireRole('admin'), ticketController.updatePriority);
router.patch('/:id/category', requireRole('admin'), ticketController.updateCategory);
router.patch('/:id/assign', requireRole('admin'), ticketController.assignTicket);
router.post('/auto-assign-preview', requireRole('admin'), ticketController.previewAutoAssign);
router.post('/:id/auto-assign', requireRole('admin'), ticketController.autoAssignTicket);
router.delete('/:id', requireRole('admin'), ticketController.deleteTicket);

module.exports = router;
