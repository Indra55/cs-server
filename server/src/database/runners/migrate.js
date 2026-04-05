require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');

async function runMigration() {
  try {
    const filePath = path.join(__dirname, '..', 'migrations', 'migrations.sql');
    const sql = fs.readFileSync(filePath, 'utf8');

    console.log('Running migration...');
    await pool.query(sql);
    console.log('Migration successfully completed!');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    pool.end();
  }
}

runMigration();
