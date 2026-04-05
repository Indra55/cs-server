require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function seed() {
  try {
    console.log('Connecting to Neon Database...');
    const result = await pool.query(`
      INSERT INTO users (full_name, email, password_hash, role) 
      VALUES ('Test Devotee', 'test.devotee@temple.com', 'mockhash', 'customer')
      ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
      RETURNING id
    `);
    const customerId = result.rows[0].id;
    const partnerId = '948ba8c9-61e5-4662-852b-77a6c4ab9e2f';

    console.log('Injecting Orders for Partner UUID: ', partnerId);
    
    // Add Priority if the column exists via altered schema, else skip
    // We'll wrap in individual inserts to suppress schema alteration errors
    
    const orders = [
      { type: 'Maha Mrityunjaya', status: 'scheduled', time: 'NOW() + interval \'2 days\'', gotra: 'Vashistha', req: 'Premium ingredients required' },
      { type: 'Satyanarayan Katha', status: 'scheduled', time: 'NOW() + interval \'5 days\'', gotra: 'Bharadwaj', req: 'Evening setup' },
      { type: 'Ganesha Puja', status: 'in_progress', time: 'NOW()', gotra: 'Kashyap', req: 'None' },
      { type: 'Navagraha Shanti', status: 'completed', time: 'NOW() - interval \'2 days\'', gotra: 'Sandilya', req: 'Customer was highly satisfied' }
    ];

    for (const ord of orders) {
       await pool.query(`
         INSERT INTO orders (customer_id, partner_id, puja_type, status, scheduled_time_utc, gotra, special_instructions)
         VALUES ($1, $2, $3, $4, ${ord.time}, $5, $6)
       `, [customerId, partnerId, ord.type, ord.status, ord.gotra, ord.req]);
    }
    
    console.log('Test orders successfully seeded!');

  } catch(e) {
    console.error('Failed to seed:', e);
  } finally {
    pool.end();
  }
}

seed();
