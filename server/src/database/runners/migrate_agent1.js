require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');

async function runMigration() {
  try {
    const filePath = path.join(__dirname, '..', 'migrations', 'agent1_migration.sql');
    const sql = fs.readFileSync(filePath, 'utf8');

    console.log('Running Agent 1 migration...');
    await pool.query(sql);
    console.log('Agent 1 migration completed successfully!');
  } catch (error) {
    console.error('Agent 1 migration failed:', error);
  } finally {
    pool.end();
  }
}

runMigration();
