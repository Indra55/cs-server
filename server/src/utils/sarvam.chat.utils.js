// Sarvam AI Chat Utility — wraps sarvam-m model for conversational onboarding
// Replaces Featherless AI for WhatsApp onboarding flows

const { SarvamAIClient } = require('sarvamai');
const config = require('../config');

// Singleton client
let client;
function getClient() {
  if (!client) {
    client = new SarvamAIClient({ apiSubscriptionKey: config.sarvamApiKey });
  }
  return client;
}

/**
 * Multi-turn chat using Sarvam AI (sarvam-m model).
 * Drop-in replacement for callFeatherlessAIChat.
 *
 * @param {Array<{role: string, content: string}>} messages - conversation history
 * @param {object} [options] - optional overrides
 * @returns {Promise<string|null>} - assistant response text or null on failure
 */
async function callSarvamChat(messages, options = {}) {
  if (!config.sarvamApiKey) {
    console.warn('[SarvamChat] No API key configured — skipping AI call');
    return null;
  }

  try {
    const sarvam = getClient();
    const response = await sarvam.chat.completions({
      model: options.model || 'sarvam-m',
      messages: messages,
    });

    return response.choices?.[0]?.message?.content || null;
  } catch (error) {
    console.error('[SarvamChat] Request failed:', error.message);
    return null;
  }
}

/**
 * Single-turn chat helper (system + user prompt).
 *
 * @param {string} systemPrompt
 * @param {string} userPrompt
 * @param {object} [options]
 * @returns {Promise<string|null>}
 */
async function callSarvamChatSingle(systemPrompt, userPrompt, options = {}) {
  return callSarvamChat([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ], options);
}

/**
 * Generate a personalised onboarding summary for a new partner using Sarvam.
 * Replaces generateOnboardingSummary from featherless.utils.js
 */
async function generateOnboardingSummarySarvam(partnerData) {
  const systemPrompt = `You are an expert onboarding assistant for a Hindu puja fulfillment platform. 
You help new partner pandits understand the platform and get started. 
Be warm, respectful, and professional. Keep responses concise (3-4 sentences).
Respond in plain text, no markdown.`;

  const userPrompt = `A new pandit partner has just registered on our platform. Generate a personalised welcome and onboarding summary for them.

Partner details:
- Name: ${partnerData.full_name}
- Region: ${partnerData.region || 'Not specified'}
- City: ${partnerData.city || 'Not specified'}
- Experience: ${partnerData.experience_years || 0} years
- Temple Affiliation: ${partnerData.temple_affiliation || 'Independent'}
- Languages: ${(partnerData.languages || ['en']).join(', ')}
- Puja Capabilities: ${(partnerData.puja_capabilities || []).join(', ') || 'Not specified yet'}

Generate a brief, warm welcome message acknowledging their experience and background. Include one practical tip about succeeding on the platform.`;

  return callSarvamChatSingle(systemPrompt, userPrompt);
}

/**
 * Generate a welcome summary for a new customer using Sarvam.
 */
async function generateCustomerWelcomeSarvam(customerData) {
  const systemPrompt = `You are a warm onboarding assistant for DeepArchana, a Hindu puja fulfillment platform.
Keep responses concise (2-3 sentences). Respond in plain text, no markdown.`;

  const userPrompt = `A new customer has registered. Generate a brief, warm welcome message.

Customer details:
- Name: ${customerData.full_name}
- City: ${customerData.city || 'Not specified'}

Welcome them and briefly mention they can now book pujas through our platform.`;

  return callSarvamChatSingle(systemPrompt, userPrompt);
}

module.exports = {
  callSarvamChat,
  callSarvamChatSingle,
  generateOnboardingSummarySarvam,
  generateCustomerWelcomeSarvam,
};
