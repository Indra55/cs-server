const express = require('express');
const { body } = require('express-validator');
const orderController = require('../controllers/order.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// PUBLIC ROUTES (No Auth)
router.get('/:id/public', orderController.getPublicOrder);

// All other order routes require authentication
router.use(authenticate);

// GET /orders/puja-types — List available puja types (public to all authenticated users)
router.get('/puja-types', orderController.listPujaTypes);

// POST /orders — Create order (customer or admin)
router.post(
  '/',
  authorize('customer', 'admin'),
  [
    body('puja_type').notEmpty().withMessage('puja_type is required'),
    body('scheduled_time').isISO8601().withMessage('scheduled_time must be a valid ISO 8601 datetime'),
    body('timezone').optional().isString(),
    body('language').optional().isString(),
    body('gotra').optional().isString(),
    body('sankalp_text').optional().isString(),
    body('nakshatra').optional().isString(),
    body('deity').optional().isString(),
    body('occasion').optional().isString(),
    body('birth_date').optional().isDate().withMessage('birth_date must be YYYY-MM-DD'),
    body('birth_place').optional().isString(),
    body('special_instructions').optional().isString(),
    body('idempotency_key').optional().isUUID(),
    body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  ],
  orderController.createOrder
);

// GET /orders — List orders (scoped by role)
router.get('/', orderController.listOrders);

// GET /orders/:id — Get order detail
router.get('/:id', orderController.getOrder);

const { embeddingEvents } = require('../workers/embedding.worker');

// GET /orders/:id/embedding-updates — SSE Endpoint for Video Embedding Status
router.get('/:id/embedding-updates', (req, res) => {
  // We keep authentication loose or assume token is passed in query for SSE,
  // but for simplicity, we let the client connect if they know the orderId.
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  const orderId = req.params.id;

  const onUpdate = (data) => {
    if (data.orderId === orderId) {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    }
  };

  embeddingEvents.on('embedding_update', onUpdate);

  // Send initial ping to keep connection alive
  res.write(': ping\n\n');

  req.on('close', () => {
    embeddingEvents.removeListener('embedding_update', onUpdate);
  });
});

const multer = require('multer');
const path = require('path');
const { ensureDir } = require('../utils/fileCleanup');

// Configure multer for video uploads
const uploadDir = '/tmp/uploads';
ensureDir(uploadDir);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueName = `ritual-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB max for video
});

// PATCH /orders/:id/status — Update status
router.patch(
  '/:id/status',
  [
    body('status').isIn(['scheduled', 'confirmed', 'in_progress', 'completed', 'cancelled'])
      .withMessage('Invalid status value'),
  ],
  orderController.updateOrderStatus
);

// POST /orders/:id/upload — Upload ritual recording
router.post(
  '/:id/upload',
  upload.single('video'),
  orderController.uploadRecording
);

// POST /orders/:orderId/admin-verdict
router.post(
  '/:orderId/admin-verdict',
  authorize('admin'),
  orderController.adminVerdict
);

// GET /orders/:orderId/checkpoints
router.get(
  '/:orderId/checkpoints',
  orderController.getCheckpoints
);

// POST /orders/:orderId/checklist
router.post(
  '/:orderId/checklist',
  authorize('partner', 'admin'),
  orderController.submitPanditChecklist
);

// GET /orders/:orderId/checklist
router.get(
  '/:orderId/checklist',
  orderController.getPanditChecklist
);

module.exports = router;
