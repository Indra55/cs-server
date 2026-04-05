const express = require('express');
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);

// GET /notifications — List notifications
router.get('/', notificationController.getNotifications);

// PATCH /notifications/read-all — Mark all as read (must be before /:id to avoid param conflict)
router.patch('/read-all', notificationController.markAllRead);

// PATCH /notifications/:id/read — Mark single as read
router.patch('/:id/read', notificationController.markRead);

module.exports = router;
