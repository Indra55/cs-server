const { sendText } = require('../whatsapp.utils');
const { callSarvamChat, generateOnboardingSummarySarvam } = require('../../utils/sarvam.chat.utils');
const authController = require('../../controllers/auth.controller');
const pool = require('../../db/pool');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');
const { translateText } = require('../../services/translate.service');

/**
 * AI_ONBOARDING — Simplified Pandit Onboarding
 * Collects all details in one conversational flow and skips manual steps.
 */

const getSystemPrompt = (languageLabel) => {
  return `You are an onboarding assistant for the DeepArchana Pandit platform.
Your job is to conversationally collect the priest's profile information.

You MUST collect these 9 details:
1. Full Name
2. Experience (Years as a priest)
3. Gotra (Family lineage)
4. Pujas you can perform (Specialties)
5. City & Region
6. Languages you can speak
7. Temple Affiliation (Which temple are you currently with?)
8. Availability (e.g. Full-time, Weekends, 9-5, etc.)
9. Ritual Items (Do you provide the puja samagri yourself?)

Rules:
- Converse in ${languageLabel}. All your responses MUST be in ${languageLabel}.
- Be warm, spiritual, and concise. Keep responses to 1-2 sentences.
- DO NOT ask for Email or Password. We don't need them.
- Ask for missing details one or two at a time.
- When ALL 9 details have been collected, you MUST stop chatting and reply ONLY with a valid JSON block containing exactly these keys: 
  { "full_name": "...", "experience_years": 0, "gotra": "...", "puja_capabilities": ["..."], "city": "...", "region": "...", "languages": ["..."], "temple_affiliation": "...", "availability": "...", "provides_samagri": "..." }
- Do not include any text before or after the JSON in the final message.`;
};

const handle = async (input, session) => {
  const lang = session.data.selectedLanguage || 'en-IN';
  const langLabel = LANGUAGE_MAP[lang] || 'English';

  if (!session.data.messages) {
    session.data.messages = [
      { role: 'system', content: getSystemPrompt(langLabel) }
    ];
  }

  session.data.messages.push({ role: 'user', content: input });

  const aiResponse = await callSarvamChat(session.data.messages);
  
  if (!aiResponse) {
    throw new Error('AI service is temporarily unavailable. Please try again in a moment.');
  }

  session.data.messages.push({ role: 'assistant', content: aiResponse });

  let parsedData = null;
  try {
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const maybeJson = JSON.parse(jsonMatch[0].replace(/\\/g, ''));
      if (maybeJson && (maybeJson.full_name || maybeJson.full_name_priest)) {
        parsedData = maybeJson;
        parsedData.full_name = maybeJson.full_name || maybeJson.full_name_priest;
      }
    }
  } catch (error) {
    console.error('[AI_ONBOARDING] Parse error:', error.message);
  }

  if (parsedData) {
    try {
      const email = `${session.phone}@whatsapp.deeparchana.com`;
      const password = Math.random().toString(36).slice(-12);

      const req = {
        body: {
          full_name: parsedData.full_name,
          email: email,
          password: password,
          role: 'partner',
          phone: session.phone
        }
      };

      let statusCode = null;
      let responseData = null;
      const res = {
        status: (code) => { statusCode = code; return res; },
        json: (data) => { responseData = data; return res; },
        cookie: () => {}
      };

      await authController.signup(req, res);
      
      let userId;
      if (statusCode === 201) {
        const uRes = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        userId = uRes.rows[0]?.id;
      } else if (responseData?.message?.includes('already exists')) {
        const uRes = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
        userId = uRes.rows[0]?.id;
      } else {
        // Fallback: if it's not JSON completion but the AI still wants to talk
        console.warn('[AI_ONBOARDING] Signup failed, continuing chat:', responseData?.message);
        return {
          nextState: 'AI_ONBOARDING',
          sessionUpdates: {
            messages: session.data.messages,
            latest_ai_message: aiResponse
          }
        };
      }

      const aiSummary = await generateOnboardingSummarySarvam(parsedData);
      await pool.query(
        `INSERT INTO partner_profiles 
         (user_id, phone, region, city, languages, puja_capabilities, experience_years, 
          temple_affiliation, preferred_language, is_onboarded, ai_onboarding_summary,
          gotra, availability, provides_samagri)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, $11, $12, $13)
         ON CONFLICT (user_id) DO UPDATE SET
          region = EXCLUDED.region, city = EXCLUDED.city, languages = EXCLUDED.languages,
          puja_capabilities = EXCLUDED.puja_capabilities, experience_years = EXCLUDED.experience_years,
          temple_affiliation = EXCLUDED.temple_affiliation, is_onboarded = true,
          ai_onboarding_summary = EXCLUDED.ai_onboarding_summary, gotra = EXCLUDED.gotra,
          availability = EXCLUDED.availability, provides_samagri = EXCLUDED.provides_samagri`,
        [
          userId, session.phone, parsedData.region || 'India', parsedData.city || 'Unknown',
          Array.isArray(parsedData.languages) ? parsedData.languages : [parsedData.languages || 'hi'], 
          Array.isArray(parsedData.puja_capabilities) ? parsedData.puja_capabilities : [parsedData.puja_capabilities || ''],
          parseInt(parsedData.experience_years) || 0, parsedData.temple_affiliation || 'Independent',
          lang, aiSummary, parsedData.gotra || null, parsedData.availability || 'Not specified',
          parsedData.provides_samagri?.toString().toLowerCase().includes('yes') || false
        ]
      );

      return {
        nextState: 'COMPLETED',
        sessionUpdates: { profileComplete: true, messages: null, onboardingSummary: aiSummary }
      };

    } catch (dbError) {
      console.error('[AI_ONBOARDING] Onboarding finalize error:', dbError.message);
      throw new Error(`Technical error finalizing your profile. Please try again.`);
    }
  }

  return {
    nextState: 'AI_ONBOARDING',
    sessionUpdates: {
      messages: session.data.messages,
      latest_ai_message: aiResponse
    }
  };
};

const prompt = async (phone, session) => {
  if (!session.data.messages || session.data.messages.length <= 1) {
    const lang = session.data.selectedLanguage || 'en-IN';
    const langLabel = LANGUAGE_MAP[lang] || 'English';
    const initialMessages = [
      { role: 'system', content: getSystemPrompt(langLabel) },
      { role: 'user', content: 'Namaste, I am a Pandit and I want to join DeepArchana.' }
    ];
    const aiResponse = await callSarvamChat(initialMessages);
    if (aiResponse) {
      const cleaned = aiResponse.replace(/<think>[\s\S]*<\/think>/g, '').trim();
      await sendText(phone, cleaned);
      session.data.messages = initialMessages;
      session.data.messages.push({ role: 'assistant', content: aiResponse });
    } else {
      await sendText(phone, '🙏 Namaste! Welcome to DeepArchana. Let\'s get you registered. Could you please tell me your full name and the city you live in?');
    }
  } else {
    // If we detected JSON, the state should have transitioned. 
    // If we are still here, we need to send the text part of the AI response.
    const rawMsg = session.data.latest_ai_message || '';
    const cleanMsg = rawMsg.replace(/<think>[\s\S]*<\/think>/g, '').replace(/\{[\s\S]*\}/g, '').trim();
    
    if (cleanMsg) {
      await sendText(phone, cleanMsg);
    } else if (rawMsg.includes('{')) {
      // It was ONLY JSON but didn't trigger completion? Send a fallback.
      await sendText(phone, '🙏 Thank you for the details. Is there anything else you\'d like to add before we finalize your profile?');
    }
  }
};

module.exports = { handle, prompt };
