const express = require('express');
const scheduleController = require('../controllers/schedule.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);

// GET /schedule/:partner_id — Get partner's priority-sorted schedule
router.get('/:partner_id', authorize('partner', 'admin'), scheduleController.getPartnerSchedule);

module.exports = router;
