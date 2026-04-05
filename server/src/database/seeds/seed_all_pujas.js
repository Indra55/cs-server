require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../../db/pool');

async function seedPujasFromJson() {
  const jsonPath = path.resolve(__dirname, '../../../../docs/all_pujas.json');
  const fileContents = fs.readFileSync(jsonPath, 'utf8');
  const allPujas = JSON.parse(fileContents);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    console.log(`Starting to seed ${allPujas.length} pujas...`);

    for (const puja of allPujas) {
      console.log(`\nProcessing Puja: ${puja.title}`);
      
      // Upsert into puja_registry
      const registryRes = await client.query(`
        INSERT INTO puja_registry (name, default_duration_min, deity, description)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (name) DO UPDATE SET
          default_duration_min = EXCLUDED.default_duration_min,
          deity = EXCLUDED.deity
        RETURNING id;
      `, [puja.title, puja.estimatedDurationMinutes, puja.deity, 'Imported from all_pujas.json']);
      
      const pujaId = registryRes.rows[0].id;

      // Delete existing steps to replace them safely (avoid duplicates during repeat executions)
      await client.query('DELETE FROM puja_steps WHERE puja_id = $1', [pujaId]);

      // Insert modules as puja_steps
      if (puja.modules && puja.modules.length > 0) {
        let stepInserted = 0;
        for (const mod of puja.modules) {
          await client.query(`
            INSERT INTO puja_steps (
              puja_id, step_number, name, video_title, is_critical, 
              estimated_minutes, recording_guide, verification
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          `, [
            pujaId, 
            mod.order, 
            mod.name, 
            mod.videoTitle, 
            mod.critical, 
            mod.estimatedMinutes, 
            JSON.stringify(mod.recordingGuide), 
            JSON.stringify(mod.verification)
          ]);
          stepInserted++;
        }
        console.log(`Inserted ${stepInserted} steps for ${puja.title}`);
      }
    }

    await client.query('COMMIT');
    console.log('\nSeeding completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error seeding data:', err);
  } finally {
    client.release();
    pool.end();
  }
}

seedPujasFromJson();
