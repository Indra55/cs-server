const express = require('express');
const assignmentController = require('../controllers/assignment.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// All assignment routes require authentication
router.use(authenticate);

// GET /assignments/pending — Partner's pending assignments
router.get('/pending', authorize('partner'), assignmentController.getPendingAssignments);

// GET /assignments/:id — Get assignment detail
router.get('/:id', assignmentController.getAssignment);

// PATCH /assignments/:id/accept — Partner accepts
router.patch('/:id/accept', authorize('partner'), assignmentController.acceptAssignment);

// PATCH /assignments/:id/reject — Partner rejects
router.patch('/:id/reject', authorize('partner'), assignmentController.rejectAssignment);

// PATCH /assignments/:id/partner — Admin override
router.patch('/:id/partner', authorize('admin'), assignmentController.adminOverride);

module.exports = router;
