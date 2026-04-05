const pool = require('../db/pool');

/**
 * GET /schedule/:partner_id — Get partner's sorted order queue with urgency scores
 */
const getPartnerSchedule = async (req, res) => {
  try {
    const { partner_id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Partners can only view their own schedule
    if (userRole === 'partner' && partner_id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden', data: null });
    }

    // Fetch active orders for this partner
    const result = await pool.query(
      `SELECT o.*, u.full_name as customer_name
       FROM orders o
       JOIN users u ON u.id = o.customer_id
       WHERE o.partner_id = $1 AND o.status IN ('confirmed', 'in_progress', 'scheduled')
       ORDER BY o.scheduled_time_utc ASC`,
      [partner_id]
    );

    const now = new Date();
    const orders = result.rows.map(order => {
      const scheduledTime = new Date(order.scheduled_time_utc);
      const hoursToStart = Math.max(0.1, (scheduledTime - now) / (1000 * 60 * 60));

      // Urgency score: (1 / hours_to_start) — higher = more urgent
      // Negative hoursToStart means overdue (extremely urgent)
      let urgencyScore;
      if (hoursToStart <= 0.1) {
        urgencyScore = 100; // Overdue — maximum urgency
      } else if (hoursToStart < 1) {
        urgencyScore = 90 + (10 * (1 - hoursToStart)); // Under 1 hour
      } else if (hoursToStart < 24) {
        urgencyScore = Math.round((1 / hoursToStart) * 100);
      } else {
        urgencyScore = Math.round((1 / hoursToStart) * 100);
      }

      // Status weight boost
      if (order.status === 'in_progress') urgencyScore += 10;

      // Determine priority label
      let priority;
      if (scheduledTime < now) {
        priority = 'overdue';
      } else if (hoursToStart <= 1) {
        priority = 'urgent';
      } else if (hoursToStart <= 24) {
        priority = 'upcoming';
      } else {
        priority = 'scheduled';
      }

      return {
        ...order,
        urgency_score: Math.min(100, urgencyScore),
        hours_to_start: Math.round(hoursToStart * 10) / 10,
        priority,
        time_to_start: formatTimeToStart(hoursToStart),
      };
    });

    // Sort by urgency (highest first)
    orders.sort((a, b) => b.urgency_score - a.urgency_score);

    // Detect scheduling conflicts (overlapping time windows)
    const conflicts = detectConflicts(result.rows);

    return res.status(200).json({
      success: true,
      message: 'Schedule retrieved',
      data: {
        orders,
        conflicts,
        summary: {
          total: orders.length,
          overdue: orders.filter(o => o.priority === 'overdue').length,
          urgent: orders.filter(o => o.priority === 'urgent').length,
          upcoming: orders.filter(o => o.priority === 'upcoming').length,
        },
      },
    });
  } catch (error) {
    console.error('GetPartnerSchedule Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * Detect overlapping time windows between orders (AG1-FR-024)
 */
function detectConflicts(orders) {
  const conflicts = [];

  // Sort by scheduled time
  const sorted = [...orders].sort(
    (a, b) => new Date(a.scheduled_time_utc) - new Date(b.scheduled_time_utc)
  );

  for (let i = 0; i < sorted.length - 1; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];

    const currentStart = new Date(current.scheduled_time_utc);
    const currentEnd = new Date(currentStart.getTime() + (current.expected_duration_min || 60) * 60 * 1000);
    const nextStart = new Date(next.scheduled_time_utc);

    if (currentEnd > nextStart) {
      conflicts.push({
        order_1: { order_id: current.order_id, puja_type: current.puja_type, start: current.scheduled_time_utc },
        order_2: { order_id: next.order_id, puja_type: next.puja_type, start: next.scheduled_time_utc },
        overlap_minutes: Math.round((currentEnd - nextStart) / (1000 * 60)),
      });
    }
  }

  return conflicts;
}

/**
 * Format hours to human-readable time-to-start
 */
function formatTimeToStart(hours) {
  if (hours <= 0) return 'Overdue';
  if (hours < 1) return `${Math.round(hours * 60)} minutes`;
  if (hours < 24) return `${Math.round(hours * 10) / 10} hours`;
  return `${Math.round(hours / 24)} days`;
}

module.exports = {
  getPartnerSchedule,
};
