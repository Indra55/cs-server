const pool = require('../db/pool');

/**
 * Ensure the pandit_checklists table exists.
 */
async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS pandit_checklists (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id VARCHAR(100) UNIQUE NOT NULL,
      puja_type VARCHAR(100),
      checklist JSONB NOT NULL,
      confirmed BOOLEAN DEFAULT FALSE,
      confirmed_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

/**
 * Upsert a pandit checklist.
 * @param {string} orderId 
 * @param {string} pujaType 
 * @param {Array} checklist 
 * @returns {Promise<object>}
 */
async function upsertPanditChecklist(orderId, pujaType, checklist) {
  const result = await pool.query(
    `INSERT INTO pandit_checklists
       (order_id, puja_type, checklist, confirmed, confirmed_at, updated_at)
     VALUES ($1, $2, $3, TRUE, NOW(), NOW())
     ON CONFLICT (order_id) DO UPDATE SET
       puja_type    = EXCLUDED.puja_type,
       checklist    = EXCLUDED.checklist,
       confirmed    = TRUE,
       confirmed_at = NOW(),
       updated_at   = NOW()
     RETURNING *`,
    [orderId, pujaType, JSON.stringify(checklist)]
  );
  return result.rows[0];
}

/**
 * Get a pandit checklist by order ID
 * @param {string} orderId 
 * @returns {Promise<object|null>}
 */
async function getChecklistByOrderId(orderId) {
  const result = await pool.query(
    'SELECT * FROM pandit_checklists WHERE order_id = $1',
    [orderId]
  );
  return result.rows[0] || null;
}

module.exports = {
  ensureTable,
  upsertPanditChecklist,
  getChecklistByOrderId
};
