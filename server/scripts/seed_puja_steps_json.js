const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  try {
    console.log('Seeding puja_steps from docs/pujas.json...');
    const docPath = path.join(__dirname, '../../docs/pujas.json');
    const raw = fs.readFileSync(docPath, 'utf8');
    const catalog = JSON.parse(raw);

    for (const puja of catalog.pujas) {
      // 1. Find matching puja_id in registry
      let registryQuery = 'SELECT id FROM puja_registry WHERE name ILIKE $1 OR description ILIKE $1 LIMIT 1';
      let searchKey = `%${puja.title.split(' ')[0]}%`; // E.g., 'Navagraha' or 'Maha'
      let match = await pool.query(registryQuery, [searchKey]);

      if (match.rows.length === 0) {
         if (puja.title.includes("Ganesha")) {
            match = await pool.query(registryQuery, ['%Ganesh Puja%']);
         } else if (puja.title.includes("Durga")) {
            match = await pool.query(registryQuery, ['%Durga Puja%']);
         }
      }

      if (match.rows.length > 0) {
        const pujaId = match.rows[0].id;
        console.log(`Matched ${puja.title} -> Registry ID: ${pujaId}`);
        // 2. Insert Steps
        for (let i = 0; i < puja.steps.length; i++) {
          const step = puja.steps[i];
          const stNum = i + 1;
          const mantra = step.mantra || step.mantra_sanskrit ? JSON.stringify({ raw: step.mantra, sans: step.mantra_sanskrit, trans: step.mantra_transliteration }) : null;
          const substeps = step.substeps ? JSON.stringify(step.substeps) : null;
          
          await pool.query(`
            INSERT INTO puja_steps (puja_id, step_number, name, description, mantra, substeps)
            VALUES ($1, $2, $3, $4, $5, $6)
          `, [pujaId, stNum, step.name, step.description || '', mantra, substeps]);
        }
        console.log(`Successfully seeded ${puja.steps.length} steps for ${puja.title}`);
      } else {
        console.log(`Could completely not match: ${puja.title}`);
      }
    }
  } catch (err) {
    console.error('Seeding failed:', err);
  } finally {
    pool.end();
  }
}

seed();
