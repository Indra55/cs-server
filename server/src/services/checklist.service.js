const pool = require('../db/pool');

/**
 * Automatically generate a checklist for an order based on the puja type template
 */
async function generateChecklistForOrder(orderId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Get order details
    const orderRes = await client.query('SELECT puja_type FROM orders WHERE order_id = $1', [orderId]);
    if (orderRes.rows.length === 0) throw new Error('Order not found');
    const pujaName = orderRes.rows[0].puja_type;

    // 2. Find Puja Registry ID - using flexible matching
    const pujaRes = await client.query(
      'SELECT id FROM puja_registry WHERE name ILIKE $1 OR description ILIKE $1 LIMIT 1', 
      [`%${pujaName.split(' ')[0]}%`]
    );
    if (pujaRes.rows.length === 0) {
      console.warn(`[Checklist] No registry entry found for "${pujaName}". Checklist will be empty.`);
      await client.query('COMMIT');
      return null;
    }
    const pujaId = pujaRes.rows[0].id;

    // 3. Create the Order Checklist record
    const checklistRes = await client.query(
      `INSERT INTO order_checklists (order_id, status)
       VALUES ($1, 'pending_approval')
       ON CONFLICT (order_id) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [orderId]
    );
    const checklistId = checklistRes.rows[0].id;

    // 4. Clear existing items to avoid duplicates on re-generation
    await client.query('DELETE FROM checklist_items WHERE checklist_id = $1', [checklistId]);

    // 5. Fetch template items
    const itemsRes = await client.query(
      'SELECT item_name, quantity, is_mandatory FROM puja_items WHERE puja_id = $1',
      [pujaId]
    );

    // 5. Populate instance checklist items
    for (const item of itemsRes.rows) {
      await client.query(
        `INSERT INTO checklist_items (checklist_id, item_name, quantity, is_mandatory, status)
         VALUES ($1, $2, $3, $4, 'needed')
         ON CONFLICT DO NOTHING`,
        [checklistId, item.item_name, item.quantity, item.is_mandatory]
      );
    }

    await client.query('COMMIT');
    console.log(`[Checklist] Generated ${itemsRes.rows.length} items for order ${orderId}`);
    return checklistId;

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[Checklist] Generation failed:', error.message);
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get checklist with all items
 */
async function getOrderChecklist(orderId) {
  const res = await pool.query(
    `SELECT oc.*, 
            json_agg(ci.* ORDER BY ci.created_at) as items
     FROM order_checklists oc
     LEFT JOIN checklist_items ci ON ci.checklist_id = oc.id
     WHERE oc.order_id = $1
     GROUP BY oc.id`,
    [orderId]
  );
  return res.rows[0];
}

/**
 * Update the status of a specific item (e.g. customer has it)
 */
async function updateItemStatus(itemId, status, userId, note = '') {
  const res = await pool.query(
    `UPDATE checklist_items 
     SET status = $1, marked_by = $2, marked_at = NOW(), note = $3
     WHERE id = $4
     RETURNING *`,
    [status, userId, note, itemId]
  );
  return res.rows[0];
}

/**
 * Pandit approves the checklist
 */
async function approveChecklist(orderId, partnerId) {
  const res = await pool.query(
    `UPDATE order_checklists
     SET status = 'approved', approver_id = $1, approved_at = NOW()
     WHERE order_id = $2
     RETURNING *`,
    [partnerId, orderId]
  );
  return res.rows[0];
}

module.exports = {
  generateChecklistForOrder,
  getOrderChecklist,
  updateItemStatus,
  approveChecklist
};
