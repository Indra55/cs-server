require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function migrate() {
  try {
    console.log('Migrating global puja_steps schema...');
    await pool.query(`
      DROP TABLE IF EXISTS puja_steps CASCADE;
      CREATE TABLE puja_steps (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          puja_id UUID REFERENCES puja_registry(id) ON DELETE CASCADE,
          step_number INT,
          name VARCHAR(255),
          description TEXT,
          mantra JSONB,
          substeps JSONB
      );
      CREATE INDEX idx_puja_steps_puja ON puja_steps(puja_id);
    `);
    console.log('Successfully recreated global puja_steps table with JSONB!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    pool.end();
  }
}

migrate();
