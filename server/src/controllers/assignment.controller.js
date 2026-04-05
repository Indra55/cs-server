const pool = require('../db/pool');
const { createNotification } = require('../services/notification.service');
const { generateChecklistForOrder } = require('../services/checklist.service');

/**
 * GET /assignments/:id — Get assignment detail
 */
const getAssignment = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT a.*, 
              o.puja_type, o.scheduled_time_utc, o.status as order_status,
              u.full_name as partner_name
       FROM assignments a
       JOIN orders o ON o.order_id = a.order_id
       JOIN users u ON u.id = a.partner_id
       WHERE a.assignment_id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Assignment not found', data: null });
    }

    // Partner can only see their own assignments
    const userRole = req.user.role;
    const userId = req.user.id;
    if (userRole === 'partner' && result.rows[0].partner_id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden', data: null });
    }

    return res.status(200).json({
      success: true,
      message: 'Assignment retrieved',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('GetAssignment Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /assignments/:id/accept — Partner accepts an assignment
 */
const acceptAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const partnerId = req.user.id;

    // Fetch assignment
    const assignResult = await pool.query(
      'SELECT * FROM assignments WHERE assignment_id = $1 AND partner_id = $2',
      [id, partnerId]
    );

    if (assignResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Assignment not found or not yours', data: null });
    }

    const assignment = assignResult.rows[0];

    if (assignment.status !== 'pending_acceptance') {
      return res.status(409).json({
        success: false,
        message: `Cannot accept: assignment is already '${assignment.status}'`,
        data: null,
      });
    }

    // Accept the assignment
    const updatedAssignment = await pool.query(
      `UPDATE assignments SET status = 'accepted', accepted_at = NOW() 
       WHERE assignment_id = $1 RETURNING *`,
      [id]
    );

    // Set partner on the order and transition to confirmed
    await pool.query(
      `UPDATE orders SET partner_id = $1, status = 'confirmed' WHERE order_id = $2`,
      [partnerId, assignment.order_id]
    );

    // Reject all other pending assignments for this order
    await pool.query(
      `UPDATE assignments SET status = 'expired' 
       WHERE order_id = $1 AND assignment_id != $2 AND status = 'pending_acceptance'`,
      [assignment.order_id, id]
    );

    // Increment partner's active order count
    await pool.query(
      'UPDATE partner_profiles SET active_order_count = active_order_count + 1 WHERE user_id = $1',
      [partnerId]
    );

    // Get order details for notification
    const orderResult = await pool.query(
      'SELECT puja_type, customer_id FROM orders WHERE order_id = $1',
      [assignment.order_id]
    );
    const order = orderResult.rows[0];

    // Notify customer that their order is confirmed
    if (order) {
      await createNotification(order.customer_id, assignment.order_id, 'order_update', {
        order_id: assignment.order_id.substring(0, 8),
        status: 'confirmed — a pandit has been assigned',
      });
    }

    // Generate Checklist for the order
    try {
      await generateChecklistForOrder(assignment.order_id);
    } catch (err) {
      console.error(`[Checklist] Failed to auto-generate for order ${assignment.order_id}:`, err.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Assignment accepted. Order is now confirmed and checklist generated.',
      data: updatedAssignment.rows[0],
    });
  } catch (error) {
    console.error('AcceptAssignment Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /assignments/:id/reject — Partner rejects an assignment
 */
const rejectAssignment = async (req, res) => {
  try {
    const { id } = req.params;
    const partnerId = req.user.id;
    const { reason } = req.body;

    // Fetch assignment
    const assignResult = await pool.query(
      'SELECT * FROM assignments WHERE assignment_id = $1 AND partner_id = $2',
      [id, partnerId]
    );

    if (assignResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Assignment not found or not yours', data: null });
    }

    const assignment = assignResult.rows[0];

    if (assignment.status !== 'pending_acceptance') {
      return res.status(409).json({
        success: false,
        message: `Cannot reject: assignment is already '${assignment.status}'`,
        data: null,
      });
    }

    // Reject this assignment
    await pool.query(
      `UPDATE assignments SET status = 'rejected', rejection_reason = $1 
       WHERE assignment_id = $2`,
      [reason || 'No reason provided', id]
    );

    // Try to offer to the next candidate
    const nextCandidate = await pool.query(
      `SELECT * FROM assignments 
       WHERE order_id = $1 AND status = 'pending_acceptance' AND partner_id != $2
       ORDER BY score DESC LIMIT 1`,
      [assignment.order_id, partnerId]
    );

    if (nextCandidate.rows.length > 0) {
      // Notify next candidate
      const orderResult = await pool.query(
        'SELECT puja_type, scheduled_time_utc FROM orders WHERE order_id = $1',
        [assignment.order_id]
      );
      const order = orderResult.rows[0];

      if (order) {
        const scheduledDate = new Date(order.scheduled_time_utc);
        await createNotification(nextCandidate.rows[0].partner_id, assignment.order_id, 'new_assignment', {
          puja_type: order.puja_type,
          date: scheduledDate.toLocaleDateString('en-IN'),
          time: scheduledDate.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Assignment rejected',
      data: null,
    });
  } catch (error) {
    console.error('RejectAssignment Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /assignments/:id/partner — Admin override assignment
 */
const adminOverride = async (req, res) => {
  try {
    const { id } = req.params;
    const { partner_id } = req.body;

    if (!partner_id) {
      return res.status(400).json({ success: false, message: 'partner_id is required', data: null });
    }

    // Verify partner exists and is onboarded
    const partnerCheck = await pool.query(
      `SELECT pp.user_id FROM partner_profiles pp 
       JOIN users u ON u.id = pp.user_id 
       WHERE pp.user_id = $1 AND pp.is_onboarded = true`,
      [partner_id]
    );

    if (partnerCheck.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Partner not found or not onboarded', data: null });
    }

    // Get the assignment to find the order
    const assignResult = await pool.query(
      'SELECT * FROM assignments WHERE assignment_id = $1',
      [id]
    );

    if (assignResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Assignment not found', data: null });
    }

    const orderId = assignResult.rows[0].order_id;

    // Expire all current assignments for this order
    await pool.query(
      `UPDATE assignments SET status = 'expired' WHERE order_id = $1 AND status = 'pending_acceptance'`,
      [orderId]
    );

    // Create a new manual assignment
    const newAssignment = await pool.query(
      `INSERT INTO assignments (order_id, partner_id, score, scoring_method, status, accepted_at)
       VALUES ($1, $2, 1.0, 'manual_override', 'accepted', NOW())
       RETURNING *`,
      [orderId, partner_id]
    );

    // Update order
    await pool.query(
      `UPDATE orders SET partner_id = $1, status = 'confirmed' WHERE order_id = $2`,
      [partner_id, orderId]
    );

    // Increment partner's active order count
    await pool.query(
      'UPDATE partner_profiles SET active_order_count = active_order_count + 1 WHERE user_id = $1',
      [partner_id]
    );

    // Generate Checklist for the order
    try {
      await generateChecklistForOrder(orderId);
    } catch (err) {
      console.error(`[Checklist] Failed to auto-generate for order ${orderId}:`, err.message);
    }

    return res.status(200).json({
      success: true,
      message: 'Assignment manually overridden and checklist generated',
      data: newAssignment.rows[0],
    });
  } catch (error) {
    console.error('AdminOverride Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /assignments/pending — Get partner's pending assignments
 */
const getPendingAssignments = async (req, res) => {
  try {
    const partnerId = req.user.id;

    const result = await pool.query(
      `SELECT a.*, o.puja_type, o.scheduled_time_utc, o.language, o.gotra, o.deity,
              u.full_name as customer_name
       FROM assignments a
       JOIN orders o ON o.order_id = a.order_id
       JOIN users u ON u.id = o.customer_id
       WHERE a.partner_id = $1 AND a.status = 'pending_acceptance'
       ORDER BY a.offered_at DESC`,
      [partnerId]
    );

    return res.status(200).json({
      success: true,
      message: 'Pending assignments retrieved',
      data: result.rows,
    });
  } catch (error) {
    console.error('GetPendingAssignments Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

module.exports = {
  getAssignment,
  acceptAssignment,
  rejectAssignment,
  adminOverride,
  getPendingAssignments,
};
