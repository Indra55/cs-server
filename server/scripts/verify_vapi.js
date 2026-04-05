const { VapiClient } = require('@vapi-ai/server-sdk');
require('dotenv').config();

async function verifyVapiSetup() {
  const apiKey = process.env.VAPI_API_KEY?.trim();
  const assistantId = process.env.VAPI_ASSISTANT_ID?.trim();
  const phoneNumberId = process.env.VAPI_PHONE_NUMBER_ID?.trim();

  if (!apiKey) {
    console.error('VAPI_API_KEY is not set');
    return;
  }

  const vapi = new VapiClient({ token: apiKey });

  try {
    console.log('--- Vapi Verification ---');

    if (assistantId) {
      console.log(`\nFetching Assistant [${assistantId}]...`);
      // Single-object request signature for SDK
      const assistant = await vapi.assistants.get({ id: assistantId });
      console.log('✅ Assistant reachable.');
      console.log('   Name:', assistant.name);
      console.log('   Model:', assistant.model?.model);
      console.log('   Tool IDs:', assistant.model?.toolIds);
      console.log('   First Message:', assistant.firstMessage);
    } else {
      console.warn('⚠️ VAPI_ASSISTANT_ID is not set in env.');
    }

    if (phoneNumberId) {
      console.log(`\nFetching Phone Number [${phoneNumberId}]...`);
      const phone = await vapi.phoneNumbers.get({ id: phoneNumberId });
      console.log('✅ Phone Number reachable.');
      console.log('   Number:', phone.number);
      console.log('   Full Object:', JSON.stringify(phone, null, 2));
      console.log('   Attached Assistant ID:', phone.assistantId);
      
      if (phone.assistantId === assistantId) {
        console.log('✅ Assistant correctly attached to phone number.');
      } else {
        console.error(`❌ DISCREPANCY: Phone is attached to assistant [${phone.assistantId}], but env says [${assistantId}].`);
      }
    } else {
      console.warn('⚠️ VAPI_PHONE_NUMBER_ID is not set in env.');
    }

    console.log('\n--- Webhook Check ---');
    const webhookUrl = process.env.VAPI_WEBHOOK_URL?.trim();
    console.log('   Configured Webhook:', webhookUrl);

  } catch (error) {
    console.error('\n❌ ERROR during verification:');
    console.error('   Status:', error.statusCode);
    console.error('   Message:', error.message);
    if (error.body) console.error('   Body:', JSON.stringify(error.body, null, 2));
  }
}

verifyVapiSetup();
