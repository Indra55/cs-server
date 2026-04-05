const { sendText, sendButtons } = require('../whatsapp.utils');
const { callSarvamChat } = require('../../utils/sarvam.chat.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');
const pool = require('../../db/pool');

/**
 * BOOK_PUJA — AI-driven conversational booking
 * Mirrors the website booking modal: collects scheduled_time, gotra, nakshatra,
 * sankalp_text, language, occasion, special_instructions via Sarvam AI chat,
 * then creates the order in the DB.
 */

const getSystemPrompt = (languageLabel, pujaName, deity, duration) => {
  return `You are a booking assistant for DeepArchana — a Hindu puja fulfillment platform.
You are helping a devotee book a "${pujaName}" puja${deity ? ` (dedicated to ${deity})` : ''}, which takes approximately ${duration || 60} minutes.

You MUST collect these booking details through a friendly conversation:
1. Scheduled Date and Time (must be in the future, ask for date and time separately or together, user can say things like "tomorrow at 10am", "15th April 3pm", etc.)
2. Gotra (family lineage name, e.g., Kashyapa, Bharadwaj — optional, can skip)
3. Nakshatra (birth star — optional, can skip)
4. Sankalp Text (the devotee's intention/prayer for this puja — optional but encouraged)
5. Occasion (reason for booking, e.g., birthday, festival, health, new home — optional)
6. Special Instructions (any specific requirements — optional)

Rules:
- Converse in ${languageLabel}. All your responses MUST be in ${languageLabel}.
- Be warm, spiritual, and concise. Keep responses to 1-3 sentences.
- Ask for the REQUIRED field (date/time) first, then optional ones.
- For optional fields, if the user says "skip" or "no", move on.
- If the user says "cancel" or "back", respond with the JSON { "action": "cancel" }
- IMPORTANT: When you have at least the scheduled date/time, and the user confirms or says they're done, respond ONLY with a JSON block:
  { "scheduled_time": "<ISO datetime string or natural language date>", "gotra": "<value or null>", "nakshatra": "<value or null>", "sankalp_text": "<value or null>", "occasion": "<value or null>", "special_instructions": "<value or null>" }
- Parse dates intelligently: "tomorrow 10am" → compute the actual ISO date, "15 April 3pm" → 2026-04-15T15:00:00
- Today's date is ${new Date().toLocaleDateString('en-IN')} and current time is ${new Date().toLocaleTimeString('en-IN')}.
- Do NOT include any text before or after the final JSON.`;
};

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();

  // Quick cancel
  if (trimmed === 'cancel' || trimmed === 'back' || trimmed === 'menu') {
    return { nextState: 'MAIN_MENU', sessionUpdates: { bookingMessages: null } };
  }

  const lang = session.data.selectedLanguage || 'en-IN';
  const langLabel = LANGUAGE_MAP[lang] || 'English';
  const pujaName = session.data.bookingPujaName || 'Puja';
  const deity = session.data.bookingPujaDeity || null;
  const duration = session.data.bookingPujaDuration || 60;

  // Initialize messages if needed
  if (!session.data.bookingMessages) {
    session.data.bookingMessages = [
      { role: 'system', content: getSystemPrompt(langLabel, pujaName, deity, duration) }
    ];
  }

  session.data.bookingMessages.push({ role: 'user', content: input });

  const aiResponse = await callSarvamChat(session.data.bookingMessages);

  if (!aiResponse) {
    throw new Error('AI service is temporarily unavailable. Please try again.');
  }

  session.data.bookingMessages.push({ role: 'assistant', content: aiResponse });

  // Check if AI returned a cancel action
  try {
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed.action === 'cancel') {
        return { nextState: 'MAIN_MENU', sessionUpdates: { bookingMessages: null } };
      }
    }
  } catch (_) {}

  // Check if AI returned the final booking JSON
  let bookingData = null;
  try {
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const maybeJson = JSON.parse(jsonMatch[0]);
      if (maybeJson.scheduled_time) {
        bookingData = maybeJson;
      }
    }
  } catch (_) {}

  if (bookingData) {
    try {
      // Parse the scheduled_time
      let scheduledDate;
      const rawTime = bookingData.scheduled_time;

      // Try parsing ISO format first
      scheduledDate = new Date(rawTime);
      if (isNaN(scheduledDate.getTime())) {
        // Try natural language parsing
        const now = new Date();
        if (rawTime.toLowerCase().includes('tomorrow')) {
          scheduledDate = new Date(now);
          scheduledDate.setDate(scheduledDate.getDate() + 1);
          const timeMatch = rawTime.match(/(\d{1,2})\s*(am|pm)/i);
          if (timeMatch) {
            let hours = parseInt(timeMatch[1]);
            if (timeMatch[2].toLowerCase() === 'pm' && hours < 12) hours += 12;
            if (timeMatch[2].toLowerCase() === 'am' && hours === 12) hours = 0;
            scheduledDate.setHours(hours, 0, 0, 0);
          } else {
            scheduledDate.setHours(10, 0, 0, 0); // default 10am
          }
        } else {
          // Last resort: set to tomorrow 10am
          scheduledDate = new Date(now);
          scheduledDate.setDate(scheduledDate.getDate() + 1);
          scheduledDate.setHours(10, 0, 0, 0);
        }
      }

      // Ensure future date
      if (scheduledDate <= new Date()) {
        scheduledDate = new Date();
        scheduledDate.setHours(scheduledDate.getHours() + 2, 0, 0, 0);
      }

      // Find the customer's user ID from their phone
      const userRes = await pool.query(
        `SELECT u.id FROM users u
         JOIN customer_profiles cp ON cp.user_id = u.id
         WHERE cp.phone = $1
         LIMIT 1`,
        [session.phone]
      );

      if (userRes.rows.length === 0) {
        // Try partner_profiles as fallback
        const partnerRes = await pool.query(
          `SELECT u.id FROM users u
           JOIN partner_profiles pp ON pp.user_id = u.id
           WHERE pp.phone = $1
           LIMIT 1`,
          [session.phone]
        );
        if (partnerRes.rows.length === 0) {
          throw new Error('Could not find your account. Please complete onboarding first.');
        }
        userRes.rows = partnerRes.rows;
      }

      const customerId = userRes.rows[0].id;

      // Validate puja_type against registry
      const pujaCheck = await pool.query(
        'SELECT id, default_duration_min FROM puja_registry WHERE name = $1 AND is_active = true',
        [pujaName]
      );

      let expectedDuration = duration;
      if (pujaCheck.rows.length > 0) {
        expectedDuration = pujaCheck.rows[0].default_duration_min;
      }

      // Create the order
      const orderResult = await pool.query(
        `INSERT INTO orders 
         (customer_id, puja_type, scheduled_time_utc, timezone_offset, language,
          gotra, sankalp_text, nakshatra, occasion, special_instructions, expected_duration_min)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING order_id, status, created_at`,
        [
          customerId, pujaName, scheduledDate, 'Asia/Kolkata',
          lang.split('-')[0] || 'hi',
          bookingData.gotra || null,
          bookingData.sankalp_text || null,
          bookingData.nakshatra || null,
          bookingData.occasion || null,
          bookingData.special_instructions || null,
          expectedDuration
        ]
      );

      const order = orderResult.rows[0];

      // Try to run assignment engine (fire-and-forget)
      try {
        const { assignOrder } = require('../../services/assignment.service');
        assignOrder(order.order_id).catch(err => {
          console.warn('[BOOK_PUJA] Assignment failed:', err.message);
        });
      } catch (_) {}

      return {
        nextState: 'BOOKING_CONFIRMED',
        sessionUpdates: {
          bookingMessages: null,
          lastOrderId: order.order_id,
          lastOrderPuja: pujaName,
          lastOrderDate: scheduledDate.toISOString(),
          lastOrderStatus: order.status,
        }
      };

    } catch (err) {
      console.error('[BOOK_PUJA] Order creation error:', err);
      throw new Error(`Failed to create order: ${err.message}`);
    }
  }

  // Continue conversation
  return {
    nextState: 'BOOK_PUJA',
    sessionUpdates: {
      bookingMessages: session.data.bookingMessages,
      latestBookingMessage: aiResponse,
    }
  };
};

const prompt = async (phone, session) => {
  if (!session.data.bookingMessages || session.data.bookingMessages.length <= 1) {
    // First time — start the booking conversation
    const lang = session.data.selectedLanguage || 'en-IN';
    const langLabel = LANGUAGE_MAP[lang] || 'English';
    const pujaName = session.data.bookingPujaName || 'Puja';
    const deity = session.data.bookingPujaDeity || null;
    const duration = session.data.bookingPujaDuration || 60;

    const systemPrompt = getSystemPrompt(langLabel, pujaName, deity, duration);
    const initialMessages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `I want to book a ${pujaName} puja.` }
    ];

    const aiResponse = await callSarvamChat(initialMessages);

    if (aiResponse) {
      const cleaned = aiResponse.replace(/<think>[\s\S]*<\/think>/g, '').replace(/\{[\s\S]*\}/g, '').trim();
      await sendText(phone, `📿 *Booking: ${pujaName}*\n${deity ? `🙏 Deity: ${deity}\n` : ''}⏱️ Duration: ~${duration} min\n\n${cleaned}\n\n_Type "cancel" to go back._`);
      session.data.bookingMessages = initialMessages;
      session.data.bookingMessages.push({ role: 'assistant', content: aiResponse });
    } else {
      await sendText(phone, `📿 Let's book your *${pujaName}* puja!\n\nWhen would you like the puja to be performed? Please share a date and time.\n\n_Type "cancel" to go back._`);
    }
  } else {
    const msg = session.data.latestBookingMessage
      ?.replace(/<think>[\s\S]*<\/think>/g, '')
      ?.replace(/\{[\s\S]*\}/g, '')
      ?.trim();
    if (msg) {
      await sendText(phone, msg);
    }
  }
};

module.exports = { handle, prompt };
