require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const pool = require('../../db/pool');

/**
 * Seed muhurat_calendar with auspicious times for ALL puja types in the registry.
 */
async function seed() {
  console.log('Seeding muhurat_calendar for all puja types...');
  
  try {
    // 1. Get all puja names from registry
    const { rows: pujas } = await pool.query('SELECT name FROM puja_registry WHERE is_active = true');
    const pujaNames = pujas.map(p => p.name);

    const genericTimings = [
      { tithi: 'Shukla Paksha', nakshatra: 'Pushya', significance: 'Auspicious for new beginnings', timeStart: '09:00', timeEnd: '11:00' },
      { tithi: 'Ekadashi', nakshatra: 'Rohini', significance: 'Ideal for spiritual activities', timeStart: '07:30', timeEnd: '09:30' },
      { tithi: 'Purnima', nakshatra: 'Shravan', significance: 'Full Moon blessings', timeStart: '18:00', timeEnd: '20:00' },
      { tithi: 'Panchami', nakshatra: 'Hasta', significance: 'Good for family rituals', timeStart: '10:00', timeEnd: '12:00' },
    ];

    for (const pujaName of pujaNames) {
      // Generate 4 slots for each puja over the next 3 weeks
      for (let i = 0; i < genericTimings.length; i++) {
        const t = genericTimings[i];
        const date = new Date();
        date.setDate(date.getDate() + 2 + i * 5); // Spread them out
        const dateStr = date.toISOString().split('T')[0];

        await pool.query(
          `INSERT INTO muhurat_calendar (puja_type, date, time_start, time_end, tithi, nakshatra, significance, is_recommended)
           VALUES ($1, $2, $3, $4, $5, $6, $7, true)
           ON CONFLICT DO NOTHING`,
          [pujaName, dateStr, t.timeStart, t.timeEnd, t.tithi, t.nakshatra, t.significance]
        );
      }
    }

    // Also add some "General" ones
    for (let i = 0; i < genericTimings.length; i++) {
      const t = genericTimings[i];
      const date = new Date();
      date.setDate(date.getDate() + 1 + i * 4);
      const dateStr = date.toISOString().split('T')[0];
      await pool.query(
        `INSERT INTO muhurat_calendar (puja_type, date, time_start, time_end, tithi, nakshatra, significance, is_recommended)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)
         ON CONFLICT DO NOTHING`,
        ['General', dateStr, t.timeStart, t.timeEnd, t.tithi, t.nakshatra, t.significance]
      );
    }

    console.log(`✅ Seeded muhurat for ${pujaNames.length} puja types!`);
  } catch (err) {
    console.error('❌ Muhurat expansion seed failed:', err);
  } finally {
    pool.end();
  }
}

seed();
