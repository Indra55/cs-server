const express = require('express');
const { body } = require('express-validator');
const partnerController = require('../controllers/partner.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// All partner routes require authentication + partner role
router.use(authenticate);
router.use(authorize('partner'));

// POST /partners/profile — Complete onboarding
router.post(
  '/profile',
  [
    body('phone').optional().isMobilePhone().withMessage('Invalid phone number'),
    body('region').notEmpty().withMessage('Region is required'),
    body('city').optional().isString(),
    body('languages').isArray({ min: 1 }).withMessage('At least one language is required'),
    body('puja_capabilities').optional().isArray(),
    body('experience_years').optional().isInt({ min: 0 }),
    body('temple_affiliation').optional().isString(),
    body('preferred_language').optional().isString(),
  ],
  partnerController.completeProfile
);

// GET /partners/profile — Get own profile
router.get('/profile', partnerController.getProfile);

// PATCH /partners/profile — Update profile
router.patch('/profile', partnerController.updateProfile);

// GET /partners/onboarding-suggest — AI suggestions
router.get('/onboarding-suggest', partnerController.getOnboardingSuggestions);

// AVAILABILITY MANAGEMENT
router.get('/availability', partnerController.getAvailability);
router.post('/availability', partnerController.addAvailability);
router.delete('/availability/:id', partnerController.deleteAvailability);

module.exports = router;
