/**
 * reset_ganesh_order.js
 * 
 * Deletes the existing Ganesh Poojan test order for the target pandit
 * and recreates it fresh (no video, status = scheduled).
 * 
 * Usage: node scripts/reset_ganesh_order.js
 */
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const ORDER_ID   = 'b04416f8-4e68-4980-a857-bb556827a1f1';
const PANDIT_ID  = '0f65ec5e-9bfe-4f39-8352-640a1704c95f';
const CUSTOMER_ID = 'a1111111-1111-1111-1111-111111111111';
const PUJA_TYPE  = 'Ganesh Poojan';

async function resetGaneshOrder() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Delete existing order and child records
    console.log(`[reset] Deleting order ${ORDER_ID} and related data...`);
    await client.query('DELETE FROM order_steps WHERE order_id = $1', [ORDER_ID]);
    await client.query('DELETE FROM order_checklists WHERE order_id = $1', [ORDER_ID]);
    await client.query('DELETE FROM orders WHERE order_id = $1', [ORDER_ID]);
    console.log(`[reset] Deleted order ${ORDER_ID}`);

    // 2. Recreate the order with same UUID, no video, status = scheduled
    await client.query(`
      INSERT INTO orders (
        order_id, customer_id, partner_id, puja_type,
        status, scheduled_time_utc, birth_place, 
        special_instructions, priority, gotra, nakshatra
      ) VALUES (
        $1, $2, $3, $4,
        'scheduled', NOW(), 'Mumbai',
        'Fresh test order for video recording pipeline', 'high', 'Kashyapa', 'Revati'
      )
    `, [ORDER_ID, CUSTOMER_ID, PANDIT_ID, PUJA_TYPE]);

    // 4. Create empty checklist
    await client.query(`
      INSERT INTO order_checklists (order_id, status)
      VALUES ($1, 'approved')
    `, [ORDER_ID]);

    await client.query('COMMIT');

    console.log('\n================================================');
    console.log('✅ Fresh Ganesh Poojan order created!');
    console.log(`   Order ID:  ${ORDER_ID}`);
    console.log(`   Pandit:    ${PANDIT_ID}`);
    console.log(`   Status:    scheduled`);
    console.log(`   Video:     NONE (clean slate)`);
    console.log('================================================\n');

  } catch (e) {
    await client.query('ROLLBACK');
    console.error('[reset] Failed:', e);
  } finally {
    client.release();
    pool.end();
  }
}

resetGaneshOrder();
