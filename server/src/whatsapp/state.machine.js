const pool = require('../db/pool');
const { sendText } = require('./whatsapp.utils');

const states = {
  GREETING: require('./states/GREETING.state'),
  LANGUAGE_SELECT: require('./states/LANGUAGE_SELECT.state'),
  ROLE_SELECT: require('./states/ROLE_SELECT.state'),
  AI_ONBOARDING: require('./states/AI_ONBOARDING.state'),
  CUSTOMER_ONBOARDING: require('./states/CUSTOMER_ONBOARDING.state'),
  PUJA_SELECTION: require('./states/PUJA_SELECTION.state'),
  SCHEDULING: require('./states/SCHEDULING.state'),
  AVAILABILITY_SETUP: require('./states/AVAILABILITY_SETUP.state'),
  SAMAGRI_SETUP: require('./states/SAMAGRI_SETUP.state'),
  LOCATION_PREFERENCES: require('./states/LOCATION_PREFERENCES.state'),
  FINAL_REVIEW: require('./states/FINAL_REVIEW.state'),
  COMPLETED: require('./states/COMPLETED.state'),
  // Post-onboarding states — full E2E pipeline
  MAIN_MENU: require('./states/MAIN_MENU.state'),
  BROWSE_PUJAS: require('./states/BROWSE_PUJAS.state'),
  BOOK_PUJA: require('./states/BOOK_PUJA.state'),
  BOOKING_CONFIRMED: require('./states/BOOKING_CONFIRMED.state'),
  ORDER_STATUS: require('./states/ORDER_STATUS.state'),
  AI_ASSISTANT: require('./states/AI_ASSISTANT.state'),
};

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const updateSession = async (phone, newState, newData) => {
  await pool.query(
    'UPDATE whatsapp_sessions SET state = $1, data = $2, updated_at = CURRENT_TIMESTAMP WHERE phone = $3',
    [newState, newData, phone]
  );
};

const processMessage = async (phone, inputStr, session) => {
  try {
    const input = inputStr?.toString().trim();
    const inputLower = input?.toLowerCase();

    // Global Commands
    if (inputLower === 'restart' || inputLower === 'reset') {
      await updateSession(phone, 'GREETING', {});
      session.state = 'GREETING';
      session.data = {};
      if (states['GREETING'].prompt) {
        await states['GREETING'].prompt(phone, session);
      }
      return;
    }

    if (inputLower === 'help') {
      await sendText(phone, '🙏 *DeepArchana Help*\n\n' +
        '📌 *Commands:*\n' +
        '• "menu" — Go to main menu\n' +
        '• "restart" — Start over from beginning\n' +
        '• "book" — Browse & book pujas\n' +
        '• "orders" — View your orders\n' +
        '• "help" — Show this message\n\n' +
        '📞 Support: support@deeparchana.com');
      return;
    }

    // Global 'menu' shortcut — jump to main menu for onboarded users
    if (inputLower === 'menu' && session.data?.profileComplete) {
      await updateSession(phone, 'MAIN_MENU', session.data);
      session.state = 'MAIN_MENU';
      if (states['MAIN_MENU'].prompt) {
        await states['MAIN_MENU'].prompt(phone, { phone, state: 'MAIN_MENU', data: session.data });
      }
      return;
    }

    const currentState = states[session.state];
    if (!currentState) {
      // Fallback
      await updateSession(phone, 'GREETING', {});
      await states['GREETING'].prompt(phone, { data: {} });
      return;
    }

    // Call the handler
    let result;
    try {
      result = await currentState.handle(input, session);
    } catch (err) {
      // If handle throws an error, we stay in the same state and send the error message.
      await sendText(phone, `⚠️ ${err.message}`);
      return;
    }

    const { nextState, sessionUpdates } = result;
    const newData = { ...session.data, ...(sessionUpdates || {}) };
    
    // Persist new state and data
    await updateSession(phone, nextState, newData);
    
    // Call the prompt of the new state
    const nextStateObj = states[nextState];
    if (nextStateObj && nextStateObj.prompt) {
      await delay(500); // Small delay to ensure smooth flow before prompting next
      await nextStateObj.prompt(phone, { phone, state: nextState, data: newData });
    }
  } catch (error) {
    console.error('State Machine Error:', error);
    await sendText(phone, 'An unexpected error occurred. Please type "restart" to try again.');
  }
};

module.exports = {
  processMessage
};
