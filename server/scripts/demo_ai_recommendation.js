/**
 * Standalone Script to Test AI Recommendations
 * Usage: node scripts/demo_ai_recommendation.js [ORDER_ID]
 */
require('dotenv').config();
const { getAIAdvice } = require('../src/services/recommendation.service');
const pool = require('../src/db/pool');

async function demo() {
  const orderId = process.argv[2];

  if (!orderId) {
    console.log('--- Fetching latest order from DB ---');
    const lastOrder = await pool.query('SELECT order_id, puja_type FROM orders ORDER BY created_at DESC LIMIT 1');
    if (lastOrder.rows.length === 0) {
      console.error('❌ No orders found in database. Please create one first.');
      process.exit(1);
    }
    await runDemo(lastOrder.rows[0].order_id, lastOrder.rows[0].puja_type);
  } else {
    await runDemo(orderId);
  }
  
  process.exit(0);
}

async function runDemo(orderId, pujaType) {
  console.log(`\n--- Requesting AI Advice for Order: ${orderId} (${pujaType || 'Unknown Type'}) ---`);
  console.log('⏳ Consulting Featherless AI Advisor...\n');

  try {
    const advice = await getAIAdvice(orderId);
    
    if (!advice) {
      console.error('❌ AI Advisor could not provide advice at this time.');
      return;
    }

    console.log('✅ AI SPIRITUAL ADVICE RECEIVED:');
    console.log('--------------------------------------------------');
    console.log(`📝 SUMMARY: \n   ${advice.summary}\n`);
    
    console.log('🎁 RECOMMENDED KITS:');
    advice.recommended_kits.forEach(kit => console.log(`   - ${kit.name}: ${kit.reason}`));
    
    console.log('\n🧘 RELATED RITUALS:');
    advice.related_pujas.forEach(p => console.log(`   - ${p.name}: ${p.reason}`));
    
    console.log('\n✨ EXPERT RITUAL TIP:');
    console.log(`   ${advice.expert_tip}`);
    console.log('--------------------------------------------------');

  } catch (err) {
    console.error('❌ Error during AI consultation:', err.message);
  }
}

demo();
