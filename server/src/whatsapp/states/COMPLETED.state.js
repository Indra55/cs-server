const { sendText, sendButtons } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');

const handle = async (input, session) => {
  // After seeing the completion message, any input transitions to MAIN_MENU
  return {
    nextState: 'MAIN_MENU',
    sessionUpdates: {}
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole || 'partner';

  let message;
  if (role === 'customer') {
    message = "🎉 Congratulations! You are now registered on DeepArchana.\n\nYou can now book pujas, track orders, and get spiritual guidance — all right here on WhatsApp!";
  } else {
    message = "🎉 Congratulations! You are now officially onboarded as a DeepArchana Partner.\n\nYou can manage your services and view orders right here on WhatsApp!";
  }

  // Translate completion message if not English
  if (lang !== 'en-IN') {
    try {
      message = await translateText(message, lang, 'en-IN');
    } catch (err) {
      console.error('[COMPLETED] Translation error, sending in English:', err.message);
    }
  }

  await sendText(phone, message);

  // Immediately show the main menu options based on role
  if (role === 'partner') {
    await sendButtons(phone, 'What would you like to do next?', [
      { id: 'menu_orders', title: '📋 View Assignments' },
      { id: 'menu_chat', title: '💬 AI Assistant' },
    ]);
  } else {
    await sendButtons(phone, 'What would you like to do next?', [
      { id: 'menu_book', title: '📿 Book a Puja' },
      { id: 'menu_orders', title: '📋 My Orders' },
      { id: 'menu_chat', title: '💬 AI Assistant' },
    ]);
  }
};

module.exports = { handle, prompt };
