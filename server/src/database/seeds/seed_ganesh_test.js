const { Pool } = require('pg');
require('dotenv').config();
const { randomUUID } = require('crypto');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const newPujaData = {
  "id": "ganesh_poojan_pavan_raina",
  "title": "Ganesh Poojan",
  "deity": "Lord Ganesha",
  "estimatedDurationMinutes": 5,
  "modules": [
    {
      "id": "mod_1",
      "order": 1,
      "name": "Pavitrikaran and Aachman",
      "videoTitle": "Shuddhikaran Video",
      "critical": true,
      "estimatedMinutes": 1,
      "recordingGuide": {
        "setup": "Baithkar dhyan mudra mein baithein, jal aur patra paas rakhein",
        "doThis": "Pavitrikaran mantra padhte hue jal se shuddhi karein",
        "sayThis": "Om Pavitra Pavitro va sarvavasthan gatopi va...",
        "commonMistakes": "Mantra ke beech mein jal chhodna bhoolna"
      },
      "verification": {
        "requiredPhrases": ["पवित्र", "केशवाय नमः", "नारायणाय नमः", "माधवाय नमः"],
        "minimumDurationSeconds": 30
      }
    },
    {
      "id": "mod_2",
      "order": 2,
      "name": "Ganesh Avahan and Mantra",
      "videoTitle": "Ganesh Poojan Main Video",
      "critical": true,
      "estimatedMinutes": 3,
      "recordingGuide": {
        "setup": "Ganesh murti ya pratima ke samne dipak aur poojan samagri rakhein",
        "doThis": "Ganesh ji ka avahan karein aur stuti mantra padhein",
        "sayThis": "Om Vakratunda Mahakaya Surya Koti Samaprabha...",
        "commonMistakes": "Mantra ka uchcharan spasht na hona"
      },
      "verification": {
        "requiredPhrases": ["गजानन", "गणपति", "वक्रतुंड", "निर्विघ्नं"],
        "minimumDurationSeconds": 120
      }
    },
    {
      "id": "mod_3",
      "order": 3,
      "name": "Prarthana and Namaskar",
      "videoTitle": "Samarpan Video",
      "critical": true,
      "estimatedMinutes": 1,
      "recordingGuide": {
        "setup": "Haath jodkar dhyan mein baithein",
        "doThis": "Devtaon ko prarthana purvak namaskar karein",
        "sayThis": "Om Shriman Maha Ganadhipataye Namah... Prarthana purvak namaskar samarpayami",
        "commonMistakes": "Namaskar ke samay dhyan hatna"
      },
      "verification": {
        "requiredPhrases": ["प्रार्थना", "नमस्कार", "समर्पयामि"],
        "minimumDurationSeconds": 30
      }
    }
  ]
};

async function seedGaneshTest() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Upsert into puja_registry
    const registryRes = await client.query(`
      INSERT INTO puja_registry (name, default_duration_min, deity, description)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (name) DO UPDATE SET
        default_duration_min = EXCLUDED.default_duration_min,
        deity = EXCLUDED.deity
      RETURNING id;
    `, [newPujaData.title, newPujaData.estimatedDurationMinutes, newPujaData.deity, 'Imported for video test']);
    
    const pujaId = registryRes.rows[0].id;

    // 2. Refresh puja_steps
    await client.query('DELETE FROM puja_steps WHERE puja_id = $1', [pujaId]);

    let stepInserted = 0;
    for (const mod of newPujaData.modules) {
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
    console.log(`Successfully mapped ${stepInserted} registry steps to Ganesh Poojan.`);

    // 3. Create a Scheduled Order for this Pandit
    const newOrderId = randomUUID();
    const customerId = 'a1111111-1111-1111-1111-111111111111'; // Dummy customer provided in seed_test_pandit
    const panditId = '0f65ec5e-9bfe-4f39-8352-640a1704c95f'; // Target Pandit

    await client.query(`
      INSERT INTO orders (order_id, customer_id, partner_id, puja_type, status, scheduled_time_utc, birth_place, special_instructions, priority, gotra, nakshatra)
      VALUES 
      ($1, $2, $3, $4, 'scheduled', NOW(), 'Mumbai', 'Test booking for video recording pipeline validation', 'high', 'Kashyapa', 'Revati')
    `, [newOrderId, customerId, panditId, newPujaData.title]);

    console.log('Successfully created testing order! Order ID:', newOrderId);
    
    // 4. Create empty checklist to prevent UI null checks failing
    await client.query(`
      INSERT INTO order_checklists (order_id, status)
      VALUES ($1, 'approved')
    `, [newOrderId]);

    await client.query('COMMIT');
    console.log('Seeding transaction successfully committed.');

  } catch(e) {
    await client.query('ROLLBACK');
    console.error('Seeding transaction failed:', e);
  } finally {
    client.release();
    pool.end();
  }
}

seedGaneshTest();
