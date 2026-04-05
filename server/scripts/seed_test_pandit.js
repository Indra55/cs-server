const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const panditId = '0f65ec5e-9bfe-4f39-8352-640a1704c95f';
    const customerId = 'a1111111-1111-1111-1111-111111111111'; // Dummy customer
    const pujaTypeId = 'b2222222-2222-2222-2222-222222222222'; // Dummy registry
    
    console.log("Seeding users...");
    // 1. Users
    await client.query(`
      INSERT INTO users (id, full_name, email, password_hash, role)
      VALUES 
      ($1, 'Test Pandit', 'pandit@test.com', 'dummy_hash', 'partner'),
      ($2, 'Test Customer', 'customer@test.com', 'dummy_hash', 'customer')
      ON CONFLICT (id) DO NOTHING
    `, [panditId, customerId]);
    
    console.log("Seeding partner_profile...");
    // 2. Partner Profile
    await client.query(`
      INSERT INTO partner_profiles (user_id, phone, experience_years, ai_onboarding_summary, puja_capabilities, city, is_onboarded)
      VALUES ($1, '9999999999', 10, 'Expert in all Vrat kathas and Havan', ARRAY['Satyanarayan Katha', 'Havan', 'Ganesh Puja']::VARCHAR[], 'Mumbai', true)
      ON CONFLICT (user_id) DO NOTHING
    `, [panditId]);
    
    console.log("Seeding puja_registry...");
    // 3. Puja Registry
    await client.query(`
      INSERT INTO puja_registry (id, name, category, default_duration_min, deity, description)
      VALUES ($1, 'Satyanarayan Katha', 'Vrat Katha', 90, 'Vishnu', 'Devotional worship of Lord Satyanarayan')
      ON CONFLICT (id) DO NOTHING
    `, [pujaTypeId]);
    
    console.log("Seeding puja_steps...");
    // 4. Puja Steps
    await client.query(`
      INSERT INTO puja_steps (puja_id, step_number, name, description)
      VALUES 
      ($1, 1, 'Initial Purifications', 'Sprinkle Holy Water everywhere'),
      ($1, 2, 'Katha Vachan', 'Recite the full Satyanarayan Katha')
    `, [pujaTypeId]);
    
    console.log("Seeding orders...");
    // 5. Orders (Scheduled, In Progress, Completed)
    const order1Id = 'c3333333-3333-3333-3333-333333333333';
    const order2Id = 'd4444444-4444-4444-4444-444444444444';
    const order3Id = 'e5555555-5555-5555-5555-555555555555';
    
    await client.query(`
      INSERT INTO orders (order_id, customer_id, partner_id, puja_type, status, scheduled_time_utc, birth_place, special_instructions, priority, gotra, nakshatra)
      VALUES 
      ($1, $2, $3, 'Satyanarayan Katha', 'scheduled', NOW() + INTERVAL '1 day', 'Mumbai', 'Nakshatra: Ashwini, Gotra: Kashyap', 'medium', 'Kashyap', 'Ashwini'),
      ($4, $2, $3, 'Satyanarayan Katha', 'in_progress', NOW() - INTERVAL '1 hour', 'Mumbai', 'Nakshatra: Krittika', 'urgent', 'Kashyap', 'Krittika'),
      ($5, $2, $3, 'Satyanarayan Katha', 'completed', NOW() - INTERVAL '3 days', 'Mumbai', 'Completed successfully', 'medium', 'Kashyap', 'N/A')
      ON CONFLICT (order_id) DO NOTHING
    `, [order1Id, customerId, panditId, order2Id, order3Id]);
    
    console.log("Seeding order_steps...");
    // 6. Order Steps (For Order 1)
    await client.query(`
      INSERT INTO order_steps (order_id, step_number, name, description, is_completed)
      VALUES 
      ($1, 1, 'Initial Purifications', 'Sprinkle Holy Water everywhere', false),
      ($1, 2, 'Katha Vachan', 'Recite the full Satyanarayan Katha', false)
    `, [order1Id]);
    
    console.log("Seeding order_checklists...");
    const checklistRes = await client.query(`
      INSERT INTO order_checklists (order_id, status)
      VALUES ($1, 'approved')
      RETURNING id
    `, [order1Id]);
    const checklistId = checklistRes.rows[0].id;

    console.log("Seeding checklist_items...");
    // 7. Checklist Items
    await client.query(`
      INSERT INTO checklist_items (checklist_id, item_name, quantity, status)
      VALUES 
      ($1, 'Mango Leaves', '10', 'needed'),
      ($1, 'Coconut', '2', 'needed')
    `, [checklistId]);
    
    await client.query('COMMIT');
    console.log("Mock data successfully seeded!");
  } catch(e) {
    await client.query('ROLLBACK');
    console.error("Mock data seeding failed: ", e);
  } finally {
    client.release();
    pool.end();
  }
}

seed();
