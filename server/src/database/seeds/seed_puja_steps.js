const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');
require('dotenv').config();

async function seedPujaSteps() {
  try {
    console.log('--- Seeding Puja Steps ---');
    const mdPath = path.join(__dirname, '../../../../docs/Puja_Steps.md');
    const content = fs.readFileSync(mdPath, 'utf8');

    // Split by horizontal rules
    const sections = content.split('---');

    for (const section of sections) {
      // Find Puja Name, e.g. ## 1. Satyanarayan Katha (Story Ritual)
      const nameMatch = section.match(/## \d+\. (.*?)\n/);
      if (!nameMatch) continue;
      
      let pujaName = nameMatch[1].trim();
      
      // Remove parenthetical descriptions if any, e.g. " (Story Ritual)"
      pujaName = pujaName.replace(/\s*\(.*?\)\s*$/, '').trim();
      
      console.log(`Processing: ${pujaName}`);

      // Find Puja ID from database
      const pujaRes = await pool.query('SELECT id FROM puja_registry WHERE name = $1', [pujaName]);
      if (pujaRes.rows.length === 0) {
        console.warn(`⚠️ Puja "${pujaName}" not found in registry. Skipping.`);
        continue;
      }
      const pujaId = pujaRes.rows[0].id;

      // Extract steps: lines starting with "Number. "
      const stepLines = section.split('\n').filter(line => /^\d+\. /.test(line.trim()));

      for (const line of stepLines) {
        const match = line.trim().match(/^(\d+)\. (.*)/);
        if (match) {
          const stepNumber = parseInt(match[1]);
          const instruction = match[2].trim();

          await pool.query(
            'INSERT INTO puja_steps (puja_id, step_number, instruction) VALUES ($1, $2, $3) ON CONFLICT (puja_id, step_number) DO UPDATE SET instruction = EXCLUDED.instruction',
            [pujaId, stepNumber, instruction]
          );
        }
      }
    }

    console.log('✅ Seeding completed successfully!');
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
  } finally {
    pool.end();
  }
}

seedPujaSteps();
