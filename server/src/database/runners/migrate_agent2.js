require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');

async function runMigration() {
  try {
    const filePath = path.join(__dirname, '..', 'migrations', 'agent2_migration.sql');
    const sql = fs.readFileSync(filePath, 'utf8');

    console.log('--- Running Agent 2 Migration (Checklist) ---');
    await pool.query(sql);
    console.log('✅ Agent 2 migration completed successfully!');
  } catch (error) {
    console.error('❌ Agent 2 migration failed:', error.message);
  } finally {
    pool.end();
  }
}

runMigration();
