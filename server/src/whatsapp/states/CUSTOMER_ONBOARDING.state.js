const { sendText } = require('../whatsapp.utils');
const { callSarvamChat, generateCustomerWelcomeSarvam } = require('../../utils/sarvam.chat.utils');
const authController = require('../../controllers/auth.controller');
const pool = require('../../db/pool');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

/**
 * CUSTOMER_ONBOARDING — Simplified Customer Onboarding
 * No email/password, just name and city.
 */

const getSystemPrompt = (languageLabel) => {
  return `You are an onboarding assistant for the DeepArchana platform.
Your job is to collect customer registration details through a friendly conversation.

You MUST collect these 2 details:
1. Full Name
2. City

Rules:
- Converse in ${languageLabel}. All your responses MUST be in ${languageLabel}.
- Be warm, spiritual, and concise. Keep responses to 1-2 sentences.
- DO NOT ask for Email or Password.
- When BOTH details have been clearly collected, you MUST stop chatting and reply ONLY with a valid JSON block containing exactly these keys: "full_name", "city".
- Do not include any readable text before or after the JSON in the final completion message.`;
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
      const maybeJson = JSON.parse(jsonMatch[0]);
      if (maybeJson && maybeJson.full_name && maybeJson.city) {
        parsedData = maybeJson;
      }
    }
  } catch (error) {
    // Not valid JSON yet
  }

  if (parsedData) {
    try {
      // 1. Generate internal credentials
      const email = `${session.phone}@whatsapp.deeparchana.com`;
      const password = Math.random().toString(36).slice(-12);

      // 2. Create User
      const req = {
        body: {
          full_name: parsedData.full_name,
          email: email,
          password: password,
          role: 'customer',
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
        throw new Error(responseData?.message || 'Failed to create account.');
      }

      // 3. Create Customer Profile
      const aiSummary = await generateCustomerWelcomeSarvam(parsedData);

      await pool.query(
        `INSERT INTO customer_profiles 
         (user_id, phone, city, preferred_language, is_onboarded, ai_onboarding_summary)
         VALUES ($1, $2, $3, $4, true, $5)
         ON CONFLICT (user_id) DO UPDATE SET
          city = EXCLUDED.city,
          is_onboarded = true,
          ai_onboarding_summary = EXCLUDED.ai_onboarding_summary`,
        [userId, session.phone, parsedData.city, lang, aiSummary]
      );

      return {
        nextState: 'COMPLETED',
        sessionUpdates: {
          profileComplete: true,
          messages: null
        }
      };

    } catch (dbError) {
      console.error('Customer Onboarding Finalization Error:', dbError);
      throw new Error(`Failed to finalize onboarding: ${dbError.message}`);
    }
  }

  return {
    nextState: 'CUSTOMER_ONBOARDING',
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
    
    const systemPrompt = getSystemPrompt(langLabel);
    const initialMessages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: 'Hi, I want to join DeepArchana as a devotee.' }
    ];
    
    const aiResponse = await callSarvamChat(initialMessages);
    
    if (aiResponse) {
      const cleaned = aiResponse.replace(/<think>[\s\S]*<\/think>/g, '').trim();
      await sendText(phone, cleaned);
      session.data.messages = initialMessages;
      session.data.messages.push({ role: 'assistant', content: aiResponse });
    } else {
      await sendText(phone, '🙏 Namaste! Welcome to DeepArchana. Let\'s get you registered. Could you please tell me your full name and which city you are from?');
    }
  } else {
    const msg = session.data.latest_ai_message?.replace(/<think>[\s\S]*<\/think>/g, '').replace(/\{[\s\S]*\}/g, '').trim();
    if (msg) {
      await sendText(phone, msg);
    }
  }
};

module.exports = { handle, prompt };
