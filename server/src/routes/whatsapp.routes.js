const express = require('express');
const webhookController = require('../whatsapp/webhook.controller');
const { whatsappSessionMiddleware } = require('../whatsapp/session.middleware');

const router = express.Router();

router.get('/webhook', webhookController.verifyWebhook);
router.post('/webhook', whatsappSessionMiddleware, webhookController.handleIncomingMessage);

module.exports = router;
