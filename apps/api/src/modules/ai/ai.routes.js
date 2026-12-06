const { Router } = require('express');
const { authenticate } = require('../../middlewares/auth');
const aiController = require('./ai.controller');

const router = Router();

router.use(authenticate);

router.post('/suggest-category', aiController.suggestCategory);

module.exports = router;
