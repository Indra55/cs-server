const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth.middleware');
const { createReview, getPartnerReviews, getOrderReview, getPartnerAvgRating } = require('../services/review.service');
const { getMuhurat, getUpcomingMuhurats } = require('../services/muhurat.service');
const pool = require('../db/pool');

router.use(authenticate);

// ==========================================
// REVIEWS
// ==========================================

/**
 * POST /features/orders/:orderId/review
 * Body: { rating: 1-5, review_text?: string }
 */
router.post('/orders/:orderId/review', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { rating, review_text } = req.body;
    const customerId = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be 1-5' });
    }

    // Verify the order belongs to this customer and is completed
    const orderRes = await pool.query(
      'SELECT order_id, customer_id, partner_id, status FROM orders WHERE order_id = $1',
      [orderId]
    );
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = orderRes.rows[0];
    if (order.customer_id !== customerId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not your order' });
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only review completed orders' });
    }
    if (!order.partner_id) {
      return res.status(400).json({ success: false, message: 'No partner assigned to this order' });
    }

    // Check if already reviewed
    const existing = await getOrderReview(orderId);
    if (existing) {
      return res.status(409).json({ success: false, message: 'Already reviewed', data: existing });
    }

    const review = await createReview(orderId, customerId, order.partner_id, rating, review_text);
    return res.status(201).json({ success: true, message: 'Review submitted', data: review });
  } catch (error) {
    console.error('CreateReview Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * GET /features/orders/:orderId/review
 */
router.get('/orders/:orderId/review', async (req, res) => {
  try {
    const review = await getOrderReview(req.params.orderId);
    return res.status(200).json({ success: true, data: review });
  } catch (error) {
    console.error('GetOrderReview Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * GET /features/partners/:partnerId/reviews
 */
router.get('/partners/:partnerId/reviews', async (req, res) => {
  try {
    const [reviews, stats] = await Promise.all([
      getPartnerReviews(req.params.partnerId),
      getPartnerAvgRating(req.params.partnerId),
    ]);
    return res.status(200).json({ success: true, data: { reviews, ...stats } });
  } catch (error) {
    console.error('GetPartnerReviews Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// ==========================================
// MUHURAT
// ==========================================

/**
 * GET /features/muhurat/:pujaType
 */
router.get('/muhurat/:pujaType', async (req, res) => {
  try {
    const muhurats = await getMuhurat(req.params.pujaType);
    return res.status(200).json({ success: true, data: muhurats });
  } catch (error) {
    console.error('GetMuhurat Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

/**
 * GET /features/muhurat
 */
router.get('/muhurat', async (req, res) => {
  try {
    const muhurats = await getUpcomingMuhurats();
    return res.status(200).json({ success: true, data: muhurats });
  } catch (error) {
    console.error('GetAllMuhurat Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// ==========================================
// LEADERBOARD
// ==========================================

/**
 * GET /features/leaderboard
 * Returns partner rankings by completed orders, avg scores, and ratings
 */
router.get('/leaderboard', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT 
        u.id as partner_id,
        u.full_name,
        pp.temple_affiliation,
        pp.city,
        pp.quality_score,
        COUNT(DISTINCT o.order_id) FILTER (WHERE o.status = 'completed') as completed_orders,
        COUNT(DISTINCT o.order_id) as total_orders,
        COALESCE(AVG(pr.rating), 0) as avg_customer_rating,
        COUNT(pr.id) as review_count,
        COALESCE(AVG((oa.analysis->>'completenessScore')::numeric), 0) as avg_completeness,
        COALESCE(AVG((oa.analysis->>'authenticityScore')::numeric), 0) as avg_authenticity
      FROM users u
      JOIN partner_profiles pp ON u.id = pp.user_id
      LEFT JOIN orders o ON o.partner_id = u.id
      LEFT JOIN order_analysis oa ON o.order_id::text = oa.order_id
      LEFT JOIN puja_reviews pr ON pr.partner_id = u.id
      WHERE u.role = 'partner'
      GROUP BY u.id, u.full_name, pp.temple_affiliation, pp.city, pp.quality_score
      ORDER BY completed_orders DESC, avg_customer_rating DESC
      LIMIT 50
    `);

    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Leaderboard Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

module.exports = router;
