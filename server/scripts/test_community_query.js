const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function testQuery() {
  const id = '8d54790f-03c1-408a-9bcd-a46f2cfa8f0b';
  try {
    const result = await pool.query(`
      SELECT cp.*, u.full_name as author_name, cm.role as author_role
      FROM community_posts cp
      LEFT JOIN users u ON u.id = cp.author_id
      LEFT JOIN community_members cm ON cm.community_id = cp.community_id AND cm.user_id = cp.author_id
      WHERE cp.community_id = $1
      ORDER BY cp.created_at ASC
    `, [id]);
    console.log("Success! Posts fetched:", result.rows.length);
  } catch (err) {
    console.error("QUERY ERROR:", err.message);
    console.error("CODE:", err.code);
  } finally {
    await pool.end();
  }
}

testQuery();
