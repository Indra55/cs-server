const pool = require('../db/pool');
const { callFeatherlessAI } = require('../utils/featherless.utils');

/**
 * Get items marked as 'needed' along with customer delivery details
 */
const getFulfillmentDetails = async (orderId) => {
  const query = `
    SELECT 
      o.order_id,
      o.puja_type,
      o.scheduled_time_utc,
      u.full_name AS customer_name,
      u.address AS customer_address,
      u.phone AS customer_phone,
      json_agg(json_build_object('item_name', ci.item_name, 'quantity', ci.quantity)) AS items
    FROM orders o
    JOIN users u ON o.customer_id = u.id
    JOIN order_checklists oc ON o.order_id = oc.order_id
    JOIN checklist_items ci ON oc.id = ci.checklist_id
    WHERE o.order_id = $1 AND ci.status = 'needed'
    GROUP BY o.order_id, u.id;
  `;
  const result = await pool.query(query, [orderId]);
  return result.rows[0];
};

/**
 * Generate a professional WhatsApp message for the vendor using Featherless AI
 */
const generateVendorWhatsAppMessage = async (orderId) => {
  const details = await getFulfillmentDetails(orderId);
  if (!details) return null;

  const systemPrompt = `You are an automated logistics assistant for a premium Puja platform. 
Generate professional WhatsApp messages for delivery vendors. No markdown, plain text only.`;

  const userPrompt = `
    Generate a professional, clear, and friendly WhatsApp message to a delivery vendor.
    
    Order Details:
    - Puja: ${details.puja_type}
    - Scheduled for: ${new Date(details.scheduled_time_utc).toLocaleString()}
    - Customer: ${details.customer_name}
    - Delivery Address: ${details.customer_address || 'Address on file'}
    - Items Needed: ${details.items.map(i => `${i.item_name} (${i.quantity})`).join(', ')}
    
    The message should greeting the vendor, list the items, specify address, and ask for confirmation.
  `;

  const aiMessage = await callFeatherlessAI(systemPrompt, userPrompt);
  
  return {
    ...details,
    whatsapp_message: aiMessage
  };
};

/**
 * Update order fulfillment status
 */
const updateFulfillmentStatus = async (orderId, vendorId, status) => {
  const query = `
    UPDATE orders 
    SET vendor_id = $1, fulfillment_status = $2, updated_at = NOW()
    WHERE order_id = $3
    RETURNING *;
  `;
  const result = await pool.query(query, [vendorId, status, orderId]);
  return result.rows[0];
};

module.exports = {
  getFulfillmentDetails,
  generateVendorWhatsAppMessage,
  updateFulfillmentStatus
};
