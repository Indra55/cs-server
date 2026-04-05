const express = require('express');
const router = express.Router();
const guidanceController = require('../controllers/guidance.controller');
const { authenticate } = require('../middleware/auth.middleware');

// Public or Protected depending on use case. 
// For now, allow protected access to ritual steps.
router.get('/steps/:pujaId', authenticate, guidanceController.getStepsByPuja);
router.get('/order/:orderId', authenticate, guidanceController.getStepsByOrder);
router.patch('/order/:orderId/steps', authenticate, guidanceController.patchStepsByOrder);

module.exports = router;
