const express = require('express');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const { getFulfillment, notifyVendor, getVendorOrders, updateOrderStatus } = require('../controllers/vendor.controller');

const router = express.Router();

/**
 * Public/Shared Fulfillment Routes (Authenticated)
 */
// GET /guidance/fulfillment/:orderId - View what items are needed and the delivery address
router.get('/fulfillment/:orderId', authenticate, getFulfillment);

// POST /guidance/fulfillment/:orderId/notify - Initiate delivery by notifying a vendor
router.post('/fulfillment/:orderId/notify', authenticate, notifyVendor);

/**
 * Vendor-Specific Routes
 */
// GET /partners/vendor/orders - List orders assigned to this vendor
router.get('/orders', authenticate, authorize(['vendor', 'admin']), getVendorOrders);

// PATCH /partners/vendor/orders/:orderId/status - Update fulfillment status
router.patch('/orders/:orderId/status', authenticate, authorize(['vendor']), updateOrderStatus);

module.exports = router;
