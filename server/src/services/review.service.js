const pool = require('../db/pool');

/**
 * Create a review for a completed order
 */
const createReview = async (orderId, customerId, partnerId, rating, reviewText) => {
  const result = await pool.query(
    `INSERT INTO puja_reviews (order_id, customer_id, partner_id, rating, review_text)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [orderId, customerId, partnerId, rating, reviewText || null]
  );

  // Update partner's quality_score as running average
  await pool.query(
    `UPDATE partner_profiles 
     SET quality_score = (
       SELECT ROUND(AVG(rating) * 2, 1) FROM puja_reviews WHERE partner_id = $1
     )
     WHERE user_id = $1`,
    [partnerId]
  );

  return result.rows[0];
};

/**
 * Get reviews for a partner
 */
const getPartnerReviews = async (partnerId) => {
  const result = await pool.query(
    `SELECT pr.*, u.full_name as customer_name, o.puja_type
     FROM puja_reviews pr
     JOIN users u ON pr.customer_id = u.id
     JOIN orders o ON pr.order_id = o.order_id
     WHERE pr.partner_id = $1
     ORDER BY pr.created_at DESC`,
    [partnerId]
  );
  return result.rows;
};

/**
 * Get review for a specific order
 */
const getOrderReview = async (orderId) => {
  const result = await pool.query(
    'SELECT * FROM puja_reviews WHERE order_id = $1',
    [orderId]
  );
  return result.rows[0] || null;
};

/**
 * Get average rating for a partner
 */
const getPartnerAvgRating = async (partnerId) => {
  const result = await pool.query(
    `SELECT AVG(rating) as avg_rating, COUNT(*) as review_count 
     FROM puja_reviews WHERE partner_id = $1`,
    [partnerId]
  );
  return {
    avgRating: parseFloat(result.rows[0].avg_rating || 0).toFixed(1),
    reviewCount: parseInt(result.rows[0].review_count || 0),
  };
};

module.exports = { createReview, getPartnerReviews, getOrderReview, getPartnerAvgRating };
