const { VapiClient } = require('@vapi-ai/server-sdk');
require('dotenv').config();

async function findPhoneNumberId() {
  const apiKey = process.env.VAPI_API_KEY?.trim();
  if (!apiKey) {
    console.error('VAPI_API_KEY is not set');
    return;
  }

  const vapi = new VapiClient({ token: apiKey });
  const targetNumber = "+14794577250"; // Cleaned version of +1 (479) 457 7250

  try {
    console.log('Listing phone numbers...');
    const numbers = await vapi.phoneNumbers.list();
    
    console.log(`Found ${numbers.length} numbers in account.`);
    
    const found = numbers.find(n => {
        const cleanN = n.number.replace(/\D/g, '');
        const cleanT = targetNumber.replace(/\D/g, '');
        return cleanN === cleanT || n.number === targetNumber;
    });

    if (found) {
      console.log(`\nSUCCESS! FOUND PHONE NUMBER:`);
      console.log(`  Number: ${found.number}`);
      console.log(`  ID: ${found.id}`);
      console.log(`\nUpdate your .env with: VAPI_PHONE_NUMBER_ID=${found.id}`);
    } else {
      console.log(`\nCould not find phone number ${targetNumber} in your Vapi account.`);
      console.log('Available numbers:');
      numbers.forEach(n => console.log(`  - ${n.number} (ID: ${n.id})`));
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
}

findPhoneNumberId();
