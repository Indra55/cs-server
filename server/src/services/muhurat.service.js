const pool = require('../db/pool');

/**
 * Get upcoming auspicious times for a puja type
 */
const getMuhurat = async (pujaType) => {
  const result = await pool.query(
    `SELECT * FROM muhurat_calendar 
     WHERE (puja_type = $1 OR puja_type = 'General') AND date >= CURRENT_DATE AND is_recommended = true
     ORDER BY date ASC, time_start ASC
     LIMIT 10`,
    [pujaType]
  );

  if (result.rows.length > 0) return result.rows;

  // FALLBACK for demo: Generate a few "auspicious" slots for any puja type
  const fallbacks = [];
  const startDay = 2; // start from day after tomorrow
  const auspiciousLabels = [
    { tithi: 'Shukla Paksha', nakshatra: 'Pushya', sig: 'Highly auspicious for new beginnings' },
    { tithi: 'Ekadashi', nakshatra: 'Rohini', sig: 'Ideal for spiritual activities' },
    { tithi: 'Purnima', nakshatra: 'Shravan', sig: 'Full Moon blessings' },
  ];

  for (let i = 0; i < 3; i++) {
    const d = new Date();
    d.setDate(d.getDate() + startDay + i * 3);
    const dateStr = d.toISOString().split('T')[0];
    const label = auspiciousLabels[i % auspiciousLabels.length];
    
    fallbacks.push({
      puja_type: pujaType,
      date: dateStr,
      time_start: '09:00',
      time_end: '11:00',
      tithi: label.tithi,
      nakshatra: label.nakshatra,
      significance: label.sig,
      is_recommended: true
    });
  }
  return fallbacks;
};

/**
 * Get all upcoming muhurats across all puja types
 */
const getUpcomingMuhurats = async () => {
  const result = await pool.query(
    `SELECT * FROM muhurat_calendar 
     WHERE date >= CURRENT_DATE AND is_recommended = true
     ORDER BY date ASC, time_start ASC
     LIMIT 20`
  );
  return result.rows;
};

module.exports = { getMuhurat, getUpcomingMuhurats };
