require('dotenv').config({ path: __dirname + '/.env' });
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function checkSeeds() {
  try {
    console.log("--- Puja Registry ---");
    const registries = await pool.query("SELECT * FROM puja_registry");
    console.table(registries.rows);

    console.log("\n--- Puja Items count per Registry ---");
    const itemCounts = await pool.query("SELECT puja_id, count(*) FROM puja_items GROUP BY puja_id");
    console.table(itemCounts.rows);

    console.log("\n--- Sample Puja Items ---");
    if (registries.rows.length > 0) {
        const firstId = registries.rows[0].id;
        const items = await pool.query("SELECT * FROM puja_items WHERE puja_id = $1 LIMIT 5", [firstId]);
        console.table(items.rows);
    }

    console.log("\n--- Recent Orders ---");
    const orders = await pool.query("SELECT order_id, puja_type, status FROM orders ORDER BY created_at DESC LIMIT 5");
    console.table(orders.rows);

    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

checkSeeds();
