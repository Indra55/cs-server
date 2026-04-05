const { sendButtons, sendText } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();

  // Route to the right state based on user selection
  if (trimmed === 'menu_book' || trimmed.includes('book') || trimmed.includes('puja')) {
    return { nextState: 'BROWSE_PUJAS', sessionUpdates: {} };
  }

  if (trimmed === 'menu_orders' || trimmed.includes('order') || trimmed.includes('status') || trimmed.includes('track')) {
    return { nextState: 'ORDER_STATUS', sessionUpdates: {} };
  }

  if (trimmed === 'menu_chat' || trimmed.includes('help') || trimmed.includes('ask') || trimmed.includes('question') || trimmed.includes('chat')) {
    return { nextState: 'AI_ASSISTANT', sessionUpdates: {} };
  }

  // Re-prompt on invalid input
  return { nextState: 'MAIN_MENU', sessionUpdates: { invalidMenuAttempt: true } };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole || 'customer';

  let bodyText = role === 'partner'
    ? '🙏 Welcome back, Partner!\n\nWhat would you like to do?'
    : '🙏 Namaste! Welcome to DeepArchana.\n\nWhat would you like to do?';

  let bookLabel = role === 'partner' ? '📋 View Assignments' : '📿 Book a Puja';
  let ordersLabel = role === 'partner' ? '👤 My Profile' : '📋 My Orders';
  let chatLabel = '💬 AI Assistant';

  if (lang !== 'en-IN') {
    try {
      const [tb, tBook, tOrders, tChat] = await Promise.all([
        translateText(bodyText.replace(/[🙏📿📋💬👤]/g, '').trim(), lang, 'en-IN'),
        translateText(role === 'partner' ? 'View Assignments' : 'Book a Puja', lang, 'en-IN'),
        translateText(role === 'partner' ? 'My Profile' : 'My Orders', lang, 'en-IN'),
        translateText('AI Assistant', lang, 'en-IN'),
      ]);
      bodyText = '🙏 ' + tb;
      bookLabel = role === 'partner' ? '📋 ' + tBook : '📿 ' + tBook;
      ordersLabel = role === 'partner' ? '👤 ' + tOrders : '📋 ' + tOrders;
      chatLabel = '💬 ' + tChat;
    } catch (err) {
      console.error('[MAIN_MENU] Translation error, English fallback:', err.message);
    }
  }

  if (session.data?.invalidMenuAttempt) {
    bodyText = '⚠️ Please select an option:\n\n' + bodyText;
  }

  await sendButtons(phone, bodyText, [
    { id: 'menu_orders', title: bookLabel.substring(0, 20) }, // Use menu_orders for View Assignments
    { id: 'menu_chat', title: chatLabel.substring(0, 20) },
  ]);
};

module.exports = { handle, prompt };
