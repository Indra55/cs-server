const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function reset() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    // 1. Truncate all tables
    console.log("Fetching all public tables...");
    const res = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");
    const tables = res.rows.map(r => r.tablename).join(', ');
    if (tables) {
       console.log(`Truncating CASCADE on: ${tables}...`);
       await client.query(`TRUNCATE TABLE ${tables} CASCADE`);
       console.log("Successfully wiped all data from all tables.");
    }
    
    // 2. Add Unique Constraints safely
    const constraints = [
      "ALTER TABLE users ADD CONSTRAINT unique_users_email UNIQUE (email)",
      "ALTER TABLE puja_registry ADD CONSTRAINT unique_puja_registry_name UNIQUE (name)",
      "ALTER TABLE vendor_profiles ADD CONSTRAINT unique_vendor_user_id UNIQUE (user_id)",
      "ALTER TABLE partner_profiles ADD CONSTRAINT unique_partner_user_id UNIQUE (user_id)"
    ];

    for (let c of constraints) {
      try {
         await client.query(c);
         console.log(`Added constraint: ${c}`);
      } catch(e) {
         if (e.code === '42710' || e.code === '42P07') {
           console.log(`Constraint already exists: ${c}`);
         } else {
           console.warn(`Could not add constraint: ${c} - ${e.message}`);
         }
      }
    }

    await client.query('COMMIT');
    console.log("Hard reset completed successfully!");
  } catch(e) {
    await client.query('ROLLBACK');
    console.error("Hard reset failed: ", e);
  } finally {
    client.release();
    pool.end();
  }
}

reset();
