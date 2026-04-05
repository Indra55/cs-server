const { VapiClient } = require('@vapi-ai/server-sdk');
require('dotenv').config();

async function checkCallLogs() {
  const apiKey = process.env.VAPI_API_KEY?.trim();
  if (!apiKey) {
    console.error('VAPI_API_KEY is not set');
    return;
  }

  const vapi = new VapiClient({ token: apiKey });

  try {
    console.log('Fetching recent call logs...');
    const calls = await vapi.calls.list({ limit: 5 });
    
    if (calls.length === 0) {
      console.log('No calls found in this Vapi account. This means calls are NOT reaching Vapi yet.');
    } else {
      console.log(`Found ${calls.length} recent calls:`);
      calls.forEach(c => {
        console.log(`- Time: ${c.createdAt}, From: ${c.customer?.number}, Status: ${c.status}, Ended Reason: ${c.endedReason}`);
      });
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

checkCallLogs();
