// Featherless AI Utility — OpenAI-compatible API wrapper
// Featherless AI provides access to open-source LLMs via an OpenAI-compatible endpoint

const FEATHERLESS_BASE_URL = process.env.FEATHERLESS_BASE_URL || 'https://api.featherless.ai/v1';
const FEATHERLESS_API_KEY = process.env.FEATHERLESS_API_KEY;
const FEATHERLESS_MODEL = process.env.FEATHERLESS_MODEL || 'Qwen/Qwen2.5-72B-Instruct';

/**
 * Generic call to Featherless AI (OpenAI-compatible chat completions)
 */
async function callFeatherlessAI(systemPrompt, userPrompt, options = {}) {
  if (!FEATHERLESS_API_KEY) {
    console.warn('[FeatherlessAI] No API key configured — skipping AI call');
    return null;
  }

  try {
    const response = await fetch(`${FEATHERLESS_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${FEATHERLESS_API_KEY}`,
      },
      body: JSON.stringify({
        model: options.model || FEATHERLESS_MODEL,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: options.temperature ?? 0.7,
        max_tokens: options.max_tokens ?? 1024,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[FeatherlessAI] API error ${response.status}: ${errorText}`);
      return null;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error) {
    console.error('[FeatherlessAI] Request failed:', error.message);
    return null;
  }
}

/**
 * Generic call to Featherless AI (OpenAI-compatible chat completions) with conversational history
 */
async function callFeatherlessAIChat(messages, options = {}) {
  if (!FEATHERLESS_API_KEY) {
    console.warn('[FeatherlessAI] No API key configured — skipping AI call');
    return null;
  }

  try {
    const response = await fetch(`${FEATHERLESS_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${FEATHERLESS_API_KEY}`,
      },
      body: JSON.stringify({
        model: options.model || FEATHERLESS_MODEL,
        messages: messages,
        temperature: options.temperature ?? 0.5,
        max_tokens: options.max_tokens ?? 1024,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[FeatherlessAI] API error ${response.status}: ${errorText}`);
      return null;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error) {
    console.error('[FeatherlessAI] Request failed:', error.message);
    return null;
  }
}

/**
 * Generate a personalised onboarding summary for a new partner
 */
async function generateOnboardingSummary(partnerData) {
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

  return callFeatherlessAI(systemPrompt, userPrompt);
}

/**
 * Suggest puja capabilities and improvements based on partner's profile
 */
async function suggestCapabilities(partnerData) {
  const systemPrompt = `You are a platform advisor for a Hindu puja fulfillment platform.
Based on a pandit's profile, suggest additional puja types they could offer and improvements.
Respond ONLY with valid JSON matching this schema:
{
  "suggested_pujas": ["string"],
  "language_suggestions": ["string"],
  "profile_tips": ["string"]
}
No markdown, no explanation — just the JSON object.`;

  const userPrompt = `Pandit profile:
- Experience: ${partnerData.experience_years || 0} years
- Region: ${partnerData.region || 'Not specified'}
- Current Capabilities: ${(partnerData.puja_capabilities || []).join(', ') || 'None listed'}
- Languages: ${(partnerData.languages || ['en']).join(', ')}
- Temple: ${partnerData.temple_affiliation || 'Independent'}

Based on their region and experience, suggest:
1. 3-5 additional puja types they likely can perform
2. 1-2 languages they could add based on their region
3. 2-3 profile improvement tips`;

  const result = await callFeatherlessAI(systemPrompt, userPrompt, { temperature: 0.5 });

  if (!result) return null;

  try {
    // Try to parse JSON from the response, handling potential markdown wrapping
    const jsonMatch = result.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
  } catch {
    console.error('[FeatherlessAI] Failed to parse suggestions JSON:', result);
    return null;
  }
}

module.exports = {
  callFeatherlessAI,
  callFeatherlessAIChat,
  generateOnboardingSummary,
  suggestCapabilities,
};
