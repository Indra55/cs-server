const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');
require('dotenv').config();

async function runMigration() {
  try {
    console.log('--- Running Recommendation & Bundling Migration ---');
    const migrationPath = path.join(__dirname, '../migrations/agent2_recommendation.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');

    await pool.query(sql);
    console.log('✅ Recommendation migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigration();
