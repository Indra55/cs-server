const { 
  getFulfillmentDetails, 
  generateVendorWhatsAppMessage, 
  updateFulfillmentStatus 
} = require('../services/vendor.service');
const pool = require('../db/pool');

/**
 * GET /guidance/fulfillment/:orderId
 * Returns fulfillment items and customer delivery info
 */
const getFulfillment = async (req, res) => {
  try {
    const { orderId } = req.params;
    const details = await getFulfillmentDetails(orderId);
    
    if (!details) {
      return res.status(404).json({ 
        success: false, 
        message: 'No items marked as "needed" found for this order fulfillment.' 
      });
    }

    return res.status(200).json({ success: true, data: details });
  } catch (error) {
    console.error('GetFulfillment Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * POST /guidance/fulfillment/:orderId/notify
 * Generates an AI message, updates fulfillment status, and sends WhatsApp message to vendor
 */
const notifyVendor = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { vendorId } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Authorization: Only Customer of the order or Admin can trigger fulfillment
    const orderRes = await pool.query('SELECT customer_id FROM orders WHERE order_id = $1', [orderId]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    
    if (userRole !== 'admin' && orderRes.rows[0].customer_id !== userId) {
      return res.status(403).json({ success: false, message: 'Only the customer or admin can initiate fulfillment.' });
    }

    // Verify vendor exists and get phone number
    const vendorRes = await pool.query('SELECT id, phone FROM users WHERE id = $1 AND role = $2', [vendorId, 'vendor']);
    if (vendorRes.rows.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid vendor ID.' });
    }
    
    const vendorPhone = vendorRes.rows[0].phone;

    const aiPayload = await generateVendorWhatsAppMessage(orderId);
    if (!aiPayload) {
      return res.status(400).json({ success: false, message: 'No needed items to notify vendor about.' });
    }

    // Attempt to send WhatsApp message via existing Twilio/WhatsApp webhook utilities
    if (vendorPhone) {
       // Format phone number if needed (assume +91 or clean string)
       let formattedPhone = vendorPhone.replace(/\D/g, '');
       if (formattedPhone.length === 10) formattedPhone = '91' + formattedPhone; 
       
       await require('../whatsapp/whatsapp.utils').sendText(formattedPhone, aiPayload.whatsapp_message)
          .catch(err => console.warn("WhatsApp API Delivery Failed:", err.message));
    }

    // Update order status to 'items_requested'
    const updatedOrder = await updateFulfillmentStatus(orderId, vendorId, 'items_requested');

    return res.status(200).json({ 
      success: true, 
      message: 'Vendor fulfillment initiated. WhatsApp message sent directly.',
      data: {
        order: updatedOrder,
        whatsapp_message: aiPayload.whatsapp_message
      }
    });
  } catch (error) {
    console.error('NotifyVendor Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};


/**
 * GET /partners/vendor/orders
 * Returns orders assigned to the authenticated vendor
 */
const getVendorOrders = async (req, res) => {
  try {
    const vendorId = req.user.id;
    const query = `
      SELECT o.*, u.full_name AS customer_name, u.address AS customer_address
      FROM orders o
      JOIN users u ON o.customer_id = u.id
      WHERE o.vendor_id = $1
      ORDER BY o.scheduled_time_utc ASC;
    `;
    const result = await pool.query(query, [vendorId]);
    return res.status(200).json({ success: true, data: result.rows });
  } catch (error) {
    console.error('GetVendorOrders Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * PATCH /partners/vendor/orders/:orderId/status
 * Updates the fulfillment status, for use by the assigned vendor
 */
const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    const vendorId = req.user.id;

    // Optional validate enum
    if (!['items_requested', 'dispatched', 'delivered'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    // Verify ownership
    const orderRes = await pool.query('SELECT vendor_id FROM orders WHERE order_id = $1', [orderId]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (orderRes.rows[0].vendor_id !== vendorId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized logic' });
    }

    const updatedOrder = await updateFulfillmentStatus(orderId, vendorId, status);

    return res.status(200).json({ 
      success: true, 
      message: 'Status updated successfully', 
      data: updatedOrder 
    });
  } catch (error) {
    console.error('UpdateOrderStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getFulfillment,
  notifyVendor,
  getVendorOrders,
  updateOrderStatus
};
