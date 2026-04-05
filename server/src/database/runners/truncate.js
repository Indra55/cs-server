require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');

const truncateTables = async () => {
  try {
    console.log('--- Database Truncation Started ---');
    const sqlPath = path.join(__dirname, '../scripts/truncate_tables.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');

    await pool.query(sql);
    console.log('All application tables truncated successfully.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Truncation Failed:', error.message);
    process.exit(1);
  }
};

truncateTables();
