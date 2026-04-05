const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function checkOrders() {
  try {
    const res = await pool.query("SELECT order_id, puja_type, status, video_s3_key FROM orders WHERE status = 'completed' LIMIT 5;");
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

checkOrders();
