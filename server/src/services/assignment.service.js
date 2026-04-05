const pool = require('../db/pool');
const { createNotification } = require('./notification.service');

/**
 * Check if a partner is available for a specific time slot, considering buffers and existing orders
 */
async function isPartnerAvailable(partnerId, scheduledTime, durationMin, bufferMin) {
  const startTime = new Date(scheduledTime);
  const endTime = new Date(startTime.getTime() + (durationMin + bufferMin) * 60 * 1000);
  const startTimeWithBuffer = new Date(startTime.getTime() - bufferMin * 60 * 1000);

  // 1. Check for overlapping orders
  const overlaps = await pool.query(
    `SELECT order_id, scheduled_time_utc, expected_duration_min 
     FROM orders 
     WHERE partner_id = $1 
       AND status IN ('confirmed', 'in_progress', 'scheduled')
       AND (
         (scheduled_time_utc BETWEEN $2 AND $3) OR
         (scheduled_time_utc + (expected_duration_min + $4) * interval '1 minute' BETWEEN $2 AND $3) OR
         ($2 BETWEEN scheduled_time_utc AND scheduled_time_utc + (expected_duration_min + $4) * interval '1 minute')
       )`,
    [partnerId, startTimeWithBuffer, endTime, bufferMin]
  );

  if (overlaps.rows.length > 0) return false;

  // 2. Check partner_availability (explicit blocks or restricted availability)
  const dayOfWeek = startTime.getUTCDay();
  const dateStr = startTime.toISOString().split('T')[0];
  const timeStr = startTime.getUTCHours().toString().padStart(2, '0') + ':' + startTime.getUTCMinutes().toString().padStart(2, '0');

  const availChecks = await pool.query(
    `SELECT * FROM partner_availability
     WHERE partner_id = $1
       AND (
         (specific_date = $2) OR
         (day_of_week = $3 AND specific_date IS NULL)
       )`,
    [partnerId, dateStr, dayOfWeek]
  );

  if (availChecks.rows.length > 0) {
    // If there are availability rules, we must satisfy them
    const blocks = availChecks.rows.filter(a => !a.is_available);
    const slots = availChecks.rows.filter(a => a.is_available);

    // If there's a specific block, unavailable
    for (const block of blocks) {
      if (timeStr >= block.start_time && timeStr <= block.end_time) return false;
    }

    // If there are allowed slots but we aren't in one, unavailable
    if (slots.length > 0) {
      let inSlot = false;
      for (const slot of slots) {
        if (timeStr >= slot.start_time && timeStr <= slot.end_time) {
          inSlot = true;
          break;
        }
      }
      if (!inSlot) return false;
    }
  }

  return true;
}

/**
 * Score a partner for a given order using rule-based weighted scoring
 * Weights: quality(30%), puja_match(25%), load(20%), language(15%), region(10%)
 * Plus: Priority boost
 */
function scorePartner(partner, order) {
  // Quality score (0-100, normalised to 0-1) — weight 30%
  let qualityScore = (partner.quality_score || 50) / 100;

  // Boost quality importance for high-priority orders
  if (order.priority === 'urgent') qualityScore *= 1.2;
  if (order.priority === 'high') qualityScore *= 1.1;

  // Puja type match (binary) — weight 25%
  const pujaCapabilities = partner.puja_capabilities || [];
  const pujaMatch = pujaCapabilities.includes(order.puja_type) ? 1.0 : 0.0;

  // Load factor (lower is better) — weight 20%
  const activeOrders = partner.active_order_count || 0;
  const loadScore = Math.max(0, 1.0 - (activeOrders * 0.2));

  // Language match — weight 15%
  const partnerLanguages = partner.languages || ['en'];
  let languageScore = 0.3;
  if (partnerLanguages.includes(order.language)) {
    languageScore = 1.0;
  }

  // Region match — weight 10%
  const regionMatch = (partner.region && order.region && 
    partner.region.toLowerCase() === order.region?.toLowerCase()) ? 1.0 : 0.5;

  let totalScore = (qualityScore * 0.30) +
                     (pujaMatch * 0.25) +
                     (loadScore * 0.20) +
                     (languageScore * 0.15) +
                     (regionMatch * 0.10);

  // Overall priority boost for the assignment itself
  if (order.priority === 'urgent') totalScore += 0.2;
  if (order.priority === 'high') totalScore += 0.1;

  return Math.round(totalScore * 100) / 100;
}

/**
 * Find eligible partners and assign the best match for an order
 */
async function assignOrder(orderId) {
  try {
    const orderResult = await pool.query('SELECT * FROM orders WHERE order_id = $1', [orderId]);
    if (orderResult.rows.length === 0) return [];
    const order = orderResult.rows[0];

    const partnersResult = await pool.query(
      `SELECT u.id, u.full_name, pp.*
       FROM users u
       JOIN partner_profiles pp ON pp.user_id = u.id
       WHERE u.role = 'partner' AND pp.is_onboarded = true`
    );

    const candidates = [];
    for (const partner of partnersResult.rows) {
      // 1. Strict Availability & Buffer Check
      const isAvailable = await isPartnerAvailable(
        partner.user_id, 
        order.scheduled_time_utc, 
        order.expected_duration_min || 60, 
        partner.default_buffer_min || 30
      );

      if (!isAvailable) continue;

      candidates.push({
        ...partner,
        score: scorePartner(partner, order),
      });
    }


    const sortedCandidates = candidates
      .filter(p => p.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);


    if (sortedCandidates.length === 0) return [];

    const assignments = [];
    for (let i = 0; i < sortedCandidates.length; i++) {
      const candidate = sortedCandidates[i];
      const result = await pool.query(
        `INSERT INTO assignments (order_id, partner_id, score, scoring_method, status)
         VALUES ($1, $2, $3, 'rule_based', 'pending_acceptance')
         RETURNING *`,
        [orderId, candidate.user_id, candidate.score]
      );
      assignments.push(result.rows[0]);

      if (i === 0) {
        const scheduledDate = new Date(order.scheduled_time_utc);
        await createNotification(candidate.user_id, orderId, 'new_assignment', {
          puja_type: order.puja_type,
          date: scheduledDate.toLocaleDateString('en-IN'),
          time: scheduledDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }

    return assignments;
  } catch (error) {
    console.error('[Assignment] assignOrder failed:', error.message);
    return [];
  }
}

module.exports = {
  assignOrder,
  scorePartner,
  isPartnerAvailable,
};
