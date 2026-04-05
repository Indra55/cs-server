/**
 * Standalone Demo: Ritual Guidance Steps
 * This script demonstrates retrieving step-by-step instructions for a puja.
 * 
 * Usage: node scripts/demo_ritual_guidance.js [PUJA_NAME_OR_ORDER_ID]
 */

const { getPujaSteps, getStepsForOrder } = require('../src/services/guidance.service');
const pool = require('../src/db/pool');
require('dotenv').config();

async function runDemo() {
  const input = process.argv[2];

  if (!input) {
    console.log('--- Ritual Guidance Demo ---');
    console.log('Searching for "Satyanarayan Katha" steps...');
    
    const pujaRes = await pool.query('SELECT id FROM puja_registry WHERE name = $1', ['Satyanarayan Katha']);
    if (pujaRes.rows.length === 0) {
      console.error('❌ Puja "Satyanarayan Katha" not found in registry.');
      process.exit(1);
    }
    
    return demoSteps(pujaRes.rows[0].id);
  }

  // Check if input is a UUID (Order ID or Puja ID)
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(input);
  
  if (isUUID) {
    // Try as Order ID first
    const orderData = await getStepsForOrder(input);
    if (orderData) {
      console.log(`\n🪔 Ritual Steps for Order: ${input}`);
      console.log(`Puja: ${orderData.puja_name}`);
      orderData.steps.forEach(s => console.log(`${s.step_number}. ${s.instruction}`));
    } else {
      // Try as Puja ID
      const steps = await getPujaSteps(input);
      if (steps.length > 0) {
        console.log(`\n🪔 Ritual Steps for Puja ID: ${input}`);
        steps.forEach(s => console.log(`${s.step_number}. ${s.instruction}`));
      } else {
        console.log('❌ No steps found for this ID.');
      }
    }
  } else {
    // Try as name
    const pujaRes = await pool.query('SELECT id FROM puja_registry WHERE name ILIKE $1', [`%${input}%`]);
    if (pujaRes.rows.length > 0) {
      const steps = await getPujaSteps(pujaRes.rows[0].id);
      console.log(`\n🪔 Ritual Steps for: ${input}`);
      steps.forEach(s => console.log(`${s.step_number}. ${s.instruction}`));
    } else {
      console.log(`❌ Puja "${input}" not found.`);
    }
  }
  
  pool.end();
}

async function demoSteps(pujaId) {
  try {
    const steps = await getPujaSteps(pujaId);
    console.log(`\n🪔 Ritual Steps for Satyanarayan Katha:`);
    steps.forEach(s => {
      console.log(`${s.step_number}. ${s.instruction}`);
    });
    console.log('----------------------------\n');
  } catch (error) {
    console.error('❌ Demo Error:', error.message);
  } finally {
    pool.end();
  }
}

runDemo();
