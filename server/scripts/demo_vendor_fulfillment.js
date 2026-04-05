/**
 * Standalone Demo: Vendor Fulfillment & AI Logistics
 * This script demonstrates fetching "needed" items for an order and
 * generating an AI-powered WhatsApp message for a delivery vendor.
 * 
 * Usage: node scripts/demo_vendor_fulfillment.js [ORDER_ID]
 */

const { getFulfillmentDetails, generateVendorWhatsAppMessage } = require('../src/services/vendor.service');
const pool = require('../src/db/pool');
require('dotenv').config();

async function runDemo() {
  const orderId = process.argv[2];

  if (!orderId) {
    console.log('--- Vendor Fulfillment Demo ---');
    console.log('Searching for a sample order with checklist items...');
    
    const sampleRes = await pool.query(`
      SELECT o.order_id 
      FROM orders o 
      JOIN order_checklists oc ON o.order_id = oc.order_id 
      JOIN checklist_items ci ON oc.id = ci.checklist_id 
      WHERE ci.status = 'needed' 
      LIMIT 1
    `);
    
    if (sampleRes.rows.length === 0) {
      console.error('❌ No orders found with items marked as "needed". Please mark some items as "needed" first.');
      process.exit(1);
    }
    
    return demoFulfillment(sampleRes.rows[0].order_id);
  }

  await demoFulfillment(orderId);
}

async function demoFulfillment(orderId) {
  try {
    console.log(`\n📦 Fetching Fulfillment Details for Order: ${orderId}`);
    const details = await getFulfillmentDetails(orderId);
    
    if (!details) {
      console.log('❌ No "needed" items found or order does not exist.');
      return;
    }

    console.log('\n--- Fulfillment Summary ---');
    console.log(`Puja Type: ${details.puja_type}`);
    console.log(`Customer:  ${details.customer_name}`);
    console.log(`Address:   ${details.customer_address}`);
    console.log(`Phone:     ${details.customer_phone}`);
    console.log(`Items:     ${details.needed_items.join(', ')}`);

    console.log('\n🤖 Generating AI WhatsApp Message for Vendor...');
    const result = await generateVendorWhatsAppMessage(orderId);
    
    console.log('\n--- AI LOGISTICS MESSAGE ---');
    console.log(result.whatsapp_message);
    console.log('----------------------------\n');

  } catch (error) {
    console.error('❌ Demo Error:', error.message);
  } finally {
    pool.end();
  }
}

runDemo();
