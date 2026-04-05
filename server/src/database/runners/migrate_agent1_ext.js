require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');

async function runExtension() {
  try {
    const filePath = path.join(__dirname, '..', 'migrations', 'agent1_migration_ext.sql');
    const sql = fs.readFileSync(filePath, 'utf8');

    console.log('Running Agent 1 Extension migration...');
    await pool.query(sql);
    console.log('Agent 1 Extension migration completed successfully!');
  } catch (error) {
    console.error('Agent 1 Extension migration failed:', error);
  } finally {
    pool.end();
  }
}

runExtension();
