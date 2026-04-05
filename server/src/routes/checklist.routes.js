const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const { getChecklist, approve, markItem } = require('../controllers/checklist.controller');

/**
 * All guidance routes are protected
 */
router.use(authenticate);

// Get checklist for an order
router.get('/:orderId', getChecklist);

// Pandit approves the checklist
router.patch('/:orderId/approve', approve);

// Mark item status (customer or pandit)
router.patch('/items/:itemId', markItem);

module.exports = router;
