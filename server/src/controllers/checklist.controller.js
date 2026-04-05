const { 
  generateChecklistForOrder, 
  getOrderChecklist, 
  updateItemStatus, 
  approveChecklist 
} = require('../services/checklist.service');
const pool = require('../db/pool');

/**
 * GET /guidance/checklist/:orderId
 */
const getChecklist = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Check if order exists and user is authorized (Customer/assigned Pandit/Admin)
    const orderRes = await pool.query('SELECT * FROM orders WHERE order_id = $1', [orderId]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    const order = orderRes.rows[0];

    if (userRole === 'customer' && order.customer_id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    if (userRole === 'partner' && order.partner_id !== userId) {
      return res.status(403).json({ success: false, message: 'Forbidden: You are not assigned to this order' });
    }

    const checklist = await getOrderChecklist(orderId);
    
    // If checklist doesn't exist OR it has no items, try to generate/re-generate
    if (!checklist || !checklist.items || checklist.items.length === 0 || (checklist.items.length === 1 && checklist.items[0] === null)) {
      const newId = await generateChecklistForOrder(orderId);
      if (newId) {
        const newChecklist = await getOrderChecklist(orderId);
        return res.status(200).json({ success: true, data: newChecklist });
      }
      if (!checklist) {
        return res.status(404).json({ success: false, message: 'Checklist not available for this puja type' });
      }
    }


    return res.status(200).json({ success: true, data: checklist });
  } catch (error) {
    console.error('GetChecklist Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * PATCH /guidance/checklist/:orderId/approve
 */
const approve = async (req, res) => {
  try {
    const { orderId } = req.params;
    const partnerId = req.user.id;

    // Verify requesting user is the assigned partner
    const orderRes = await pool.query('SELECT partner_id FROM orders WHERE order_id = $1', [orderId]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (orderRes.rows[0].partner_id !== partnerId) {
      return res.status(403).json({ success: false, message: 'Only the assigned pandit can approve the checklist' });
    }

    const updated = await approveChecklist(orderId, partnerId);
    return res.status(200).json({ success: true, message: 'Checklist approved by pandit', data: updated });
  } catch (error) {
    console.error('ApproveChecklist Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * PATCH /guidance/checklist/items/:itemId
 */
const markItem = async (req, res) => {
  try {
    const { itemId } = req.params;
    const { status, note } = req.body;
    const userId = req.user.id;

    if (!['needed', 'already_has', 'not_applicable'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const updated = await updateItemStatus(itemId, status, userId, note);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Item not found' });
    }

    return res.status(200).json({ success: true, message: 'Item status updated', data: updated });
  } catch (error) {
    console.error('MarkItem Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getChecklist,
  approve,
  markItem
};
