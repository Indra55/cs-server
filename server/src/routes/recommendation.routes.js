const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const { getBundles, getRelated, getItemUsage, getAIRecommendations } = require('../controllers/recommendation.controller');

/**
 * Recommendations are accessible to all authenticated users (Customers & Pandits)
 */
router.use(authenticate);

// Suggested bundles (kits) for an order
router.get('/bundles/:orderId', getBundles);

// Related puja types (cross-ritual suggestions)
router.get('/related/:pujaType', getRelated);

// Reverse lookup: which pujas use this item?
router.get('/item-usage/:itemName', getItemUsage);

// AI-powered ritual advice
router.get('/ai/:orderId', getAIRecommendations);

module.exports = router;
