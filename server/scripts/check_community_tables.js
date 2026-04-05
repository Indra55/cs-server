const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function checkTables() {
  try {
    const res = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('communities', 'community_members', 'community_posts');
    `);
    console.log("Existing tables:", res.rows.map(r => r.table_name));
    
    if (res.rows.length < 3) {
      console.log("Missing tables! Need to migrate.");
    } else {
      // Also check for any posts in the community mentioned in error
      const postsRes = await pool.query("SELECT COUNT(*) FROM community_posts WHERE community_id = '8d54790f-03c1-408a-9bcd-a46f2cfa8f0b'");
      console.log("Post count for 8d54790f-03c1-408a-9bcd-a46f2cfa8f0b:", postsRes.rows[0].count);
    }
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

checkTables();
