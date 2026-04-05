require('dotenv').config();
const pool = require('../../db/pool');

const pujaItemTemplates = {
  'Satyanarayan Katha': [
    { name: 'Satyanarayan Photo/Idol', qty: '1', mandatory: true },
    { name: 'Pure Ghee', qty: '200g', mandatory: true },
    { name: 'Flowers (Mixed)', qty: '1 bunch', mandatory: true },
    { name: 'Fruits (5 types)', qty: '5', mandatory: false },
    { name: 'Sancetified Water (Ganga Jal)', qty: '1 bottle', mandatory: true },
    { name: 'Incense Sticks (Agarbatti)', qty: '1 pack', mandatory: true },
    { name: 'Betel Leaves & Nuts', qty: '5 each', mandatory: true }
  ],
  'Ganesh Puja': [
    { name: 'Ganesh Idol', qty: '1', mandatory: true },
    { name: 'Modak', qty: '11/21', mandatory: false },
    { name: 'Durva Grass', qty: '21 blades', mandatory: true },
    { name: 'Red Cloth', qty: '1 meter', mandatory: true },
    { name: 'Coconut', qty: '1', mandatory: true }
  ],
  'Lakshmi Puja': [
    { name: 'Lakshmi Idol/Coin', qty: '1', mandatory: true },
    { name: 'Lotus Flower', qty: '2', mandatory: false },
    { name: 'Sweets (Ladoo/Barfi)', qty: '500g', mandatory: true },
    { name: 'Kuber Yantra', qty: '1', mandatory: false }
  ],
  'Annaprashan (First Rice-Feeding)': [
    { name: 'Silver Bowl & Spoon', qty: '1 set', mandatory: true },
    { name: 'Rice Kheer (Payasam)', qty: '1 bowl', mandatory: true },
    { name: 'Baby New Clothes', qty: '1 set', mandatory: true },
    { name: 'Honey & Ghee', qty: 'Small quantity', mandatory: false }
  ],
  'Bhoomi Pujan (Earth Worship)': [
    { name: 'Brick (Ishtika)', qty: '5', mandatory: true },
    { name: 'Turmeric & Kumkum', qty: '1 pkt each', mandatory: true },
    { name: 'Navaratna (9 gems)', qty: '1 set', mandatory: false },
    { name: 'Copper Pot (Kalash)', qty: '1', mandatory: true },
    { name: 'Mango Leaves', qty: '5-7', mandatory: true }
  ],
  'Durga Puja': [
    { name: 'Durga Photo/Idol', qty: '1', mandatory: true },
    { name: 'Red Chunri', qty: '1', mandatory: true },
    { name: 'Shringar Kit', qty: '1', mandatory: false },
    { name: 'Bilva Leaves', qty: '108', mandatory: true }
  ],
  'Griha Pravesh': [
    { name: 'Copper Kalash', qty: '1', mandatory: true },
    { name: 'Milk', qty: '1 litre', mandatory: true },
    { name: 'Jaggery', qty: '100g', mandatory: true },
    { name: 'Toran (Flower Garland)', qty: '1', mandatory: true }
  ]
};




async function seed() {
  try {
    console.log('Seeding puja_items templates...');

    // 1. Get all pujas from registry to map names to IDs
    const pujas = await pool.query('SELECT id, name FROM puja_registry');
    const pujaMap = {};
    pujas.rows.forEach(p => pujaMap[p.name] = p.id);

    for (const [pujaName, items] of Object.entries(pujaItemTemplates)) {
      const pujaId = pujaMap[pujaName];
      if (!pujaId) {
        console.warn(`Warning: Puja "${pujaName}" not found in registry. Skipping items.`);
        continue;
      }

      for (const item of items) {
        await pool.query(
          `INSERT INTO puja_items (puja_id, item_name, quantity, is_mandatory)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
          [pujaId, item.name, item.qty, item.mandatory]
        );
      }
    }

    console.log('✅ Puja items seeded successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error);
  } finally {
    pool.end();
  }
}

 seed();
