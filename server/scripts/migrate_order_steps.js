require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    console.log('Migrating order_steps schema...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_steps (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          order_id UUID REFERENCES orders(order_id) ON DELETE CASCADE,
          step_number INT,
          name VARCHAR(255),
          description TEXT,
          mantra JSONB,
          substeps JSONB,
          is_completed BOOLEAN DEFAULT false,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          UNIQUE(order_id, step_number)
      );

      CREATE INDEX IF NOT EXISTS idx_order_steps_order ON order_steps(order_id);
    `);
    console.log('Successfully created order_steps table!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    pool.end();
  }
}

migrate();
