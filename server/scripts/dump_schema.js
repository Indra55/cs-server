const { Pool } = require('pg');
require('dotenv').config();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
pool.query(`
SELECT table_name, column_name 
FROM information_schema.columns 
WHERE table_schema = 'public' AND table_name IN ('partner_profiles', 'orders', 'users', 'order_steps')
`, (err, res) => {
    const map = {};
    for (let r of res.rows) {
        if (!map[r.table_name]) map[r.table_name] = [];
        map[r.table_name].push(r.column_name);
    }
    console.log(map);
    pool.end();
});
