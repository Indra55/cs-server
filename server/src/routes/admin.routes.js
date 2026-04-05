const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth.middleware');
const adminController = require('../controllers/admin.controller');

router.use(authenticate);
router.use(authorize('admin')); // Restrict all these to admin

router.get('/dashboard', adminController.getDashboardStats);
router.get('/orders', adminController.listAdminOrders);
router.get('/orders/:orderId', adminController.getOrderDetail);
router.get('/partners', adminController.listPartners);
router.get('/partners/:partnerId', adminController.getPartnerDetail);
router.get('/verifications', adminController.listPendingVerifications);
router.get('/verifications/history', adminController.listVerificationHistory);
router.get('/analytics', adminController.getAnalytics);

module.exports = router;
