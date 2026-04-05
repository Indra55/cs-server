require('dotenv').config();
const pool = require('../../db/pool');

const KIT_DATA = [
  {
    name: 'Ganesha Pujan Kit',
    price: 599.00,
    source_url: 'https://pujasamagrionline.in/shop/ganesha-pujan-kit/',
    items: [
      { name: 'Ganesh Idol', qty: '1' },
      { name: 'Red Cloth', qty: '1m' },
      { name: 'Gangajal', qty: '1 bottle' },
      { name: 'Kumkum', qty: '1 pack' },
      { name: 'Akshat', qty: '1 pack' },
      { name: 'Chandan', qty: '1 pack' },
      { name: 'Moli', qty: '1 piece' },
      { name: 'Supari', qty: '5' },
      { name: 'Camphor', qty: '1 pack' },
      { name: 'Durva Grass', qty: '1 bunch' }
    ]
  },
  {
    name: 'Satyanarayan Pujan Kit',
    price: 499.00,
    source_url: 'https://pujasamagrionline.in/shop/satyanarayan-pujan/',
    items: [
      { name: 'Satyanarayan Katha Book', qty: '1' },
      { name: 'Panchmeva', qty: '100g' },
      { name: 'Havan Samagri', qty: '1 pack' },
      { name: 'Honey', qty: '1 bottle' },
      { name: 'Janeu', qty: '2' },
      { name: 'Gangajal', qty: '1 bottle' },
      { name: 'Akshat', qty: '1 pack' },
      { name: 'Sindoor', qty: '1 pack' }
    ]
  }
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const kit of KIT_DATA) {
      // 1. Create Bundle
      const bundleRes = await client.query(
        `INSERT INTO bundles (name, price, source_url) 
         VALUES ($1, $2, $3) 
         ON CONFLICT (name) DO UPDATE SET price = $2, source_url = $3
         RETURNING id`,
        [kit.name, kit.price, kit.source_url]
      );
      const bundleId = bundleRes.rows[0].id;

      for (const item of kit.items) {
        // 2. Create Item in Catalog
        const itemRes = await client.query(
          `INSERT INTO item_catalog (name) 
           VALUES ($1) 
           ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
           RETURNING id`,
          [item.name]
        );
        const itemId = itemRes.rows[0].id;

        // 3. Link Item to Bundle
        await client.query(
          `INSERT INTO bundle_items (bundle_id, item_id, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (bundle_id, item_id) DO UPDATE SET quantity = $3`,
          [bundleId, itemId, item.qty]
        );
      }
    }

    // 4. Set up Recommendations (Ganesha Pujan -> Satyanarayan Katha)
    const pujas = await client.query("SELECT id, name FROM puja_registry WHERE name IN ('Ganesha Puja', 'Satyanarayan Katha')");
    const ganesha = pujas.rows.find(p => p.name === 'Ganesha Puja');
    const satyanarayan = pujas.rows.find(p => p.name === 'Satyanarayan Katha');

    if (ganesha && satyanarayan) {
      await client.query(
        `INSERT INTO puja_recommendations (puja_id, recommended_puja_id, recommendation_reason, relevance_score)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING`,
        [ganesha.id, satyanarayan.id, 'Ganesha Pujan is traditionally performed first to remove obstacles before Satyanarayan Katha.', 0.95]
      );
    }

    await client.query('COMMIT');
    console.log('✅ Recommendations and bundles seeded successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', error.message);
  } finally {
    client.release();
    pool.end();
  }
}

seed();
