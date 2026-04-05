require('dotenv').config();
const pool = require('../../db/pool');

const pujaTypes = [
  { name: 'Satyanarayan Katha', category: 'Vrat Katha', duration: 90, deity: 'Vishnu', description: 'Devotional worship of Lord Satyanarayan with katha recitation' },
  { name: 'Ganesh Puja', category: 'Deity Puja', duration: 60, deity: 'Ganesh', description: 'Worship of Lord Ganesh for removing obstacles and new beginnings' },
  { name: 'Lakshmi Puja', category: 'Deity Puja', duration: 60, deity: 'Lakshmi', description: 'Worship of Goddess Lakshmi for wealth and prosperity' },
  { name: 'Rudra Abhishek', category: 'Abhishek', duration: 120, deity: 'Shiva', description: 'Sacred bathing ritual of Shiva Lingam with Rudram chanting' },
  { name: 'Navagraha Puja', category: 'Graha Shanti', duration: 90, deity: 'Navagraha', description: 'Worship of nine celestial bodies for planetary peace' },
  { name: 'Griha Pravesh', category: 'Sanskar', duration: 120, deity: 'Ganesh/Lakshmi', description: 'Housewarming ceremony with Vastu Shanti and Ganesh-Lakshmi puja' },
  { name: 'Maha Mrityunjaya Japa', category: 'Japa', duration: 90, deity: 'Shiva', description: 'Chanting of Maha Mrityunjaya mantra for health and longevity' },
  { name: 'Sunderkand Path', category: 'Path', duration: 120, deity: 'Hanuman', description: 'Recitation of Sunderkand from Ramcharitmanas' },
  { name: 'Hanuman Chalisa Path', category: 'Path', duration: 45, deity: 'Hanuman', description: 'Recitation of 40 verses in praise of Lord Hanuman' },
  { name: 'Durga Puja', category: 'Deity Puja', duration: 90, deity: 'Durga', description: 'Worship of Goddess Durga for protection and strength' },
  { name: 'Saraswati Puja', category: 'Deity Puja', duration: 60, deity: 'Saraswati', description: 'Worship of Goddess Saraswati for knowledge and wisdom' },
  { name: 'Kaal Sarp Dosh Nivaran', category: 'Dosh Nivaran', duration: 150, deity: 'Shiva/Rahu-Ketu', description: 'Ritual to mitigate Kaal Sarp Dosh in horoscope' },
  { name: 'Vastu Shanti', category: 'Shanti', duration: 120, deity: 'Vastu Purush', description: 'Ritual to harmonise the energies of a building per Vastu Shastra' },
  { name: 'Vivah Puja', category: 'Sanskar', duration: 180, deity: 'Agni', description: 'Hindu wedding ceremony with sacred fire rituals' },
  { name: 'Mundan Ceremony', category: 'Sanskar', duration: 60, deity: 'Various', description: 'First head-shaving ceremony for a child' },
  { name: 'Namkaran Ceremony', category: 'Sanskar', duration: 45, deity: 'Various', description: 'Name-giving ceremony for a newborn' },
  { name: 'Annaprashan', category: 'Sanskar', duration: 45, deity: 'Various', description: 'First rice-feeding ceremony for an infant' },
  { name: 'Mahamrityunjaya Havan', category: 'Havan', duration: 120, deity: 'Shiva', description: 'Fire ritual with Mahamrityunjaya mantra for health' },
  { name: 'Rudrabhishek', category: 'Abhishek', duration: 90, deity: 'Shiva', description: 'Abhishek of Shiva Lingam with Rudra Sukta chanting' },
  { name: 'Bhoomi Pujan', category: 'Sanskar', duration: 90, deity: 'Bhoomi Devi', description: 'Earth worship before construction begins on a plot' },
];

async function seed() {
  try {
    console.log('Seeding puja_registry...');

    for (const puja of pujaTypes) {
      await pool.query(
        `INSERT INTO puja_registry (name, category, default_duration_min, deity, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (name) DO NOTHING`,
        [puja.name, puja.category, puja.duration, puja.deity, puja.description]
      );
    }

    console.log(`Seeded ${pujaTypes.length} puja types successfully!`);
  } catch (error) {
    console.error('Seeding failed:', error);
  } finally {
    pool.end();
  }
}

seed();
