const { sendText, sendButtons } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

/**
 * BOOKING_CONFIRMED — Confirmation after a successful WhatsApp booking
 */

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();

  if (trimmed === 'menu' || trimmed === 'home' || trimmed === 'back' || trimmed === 'main_menu') {
    return { nextState: 'MAIN_MENU', sessionUpdates: {} };
  }

  if (trimmed === 'book_another' || trimmed.includes('book') || trimmed.includes('another')) {
    return { nextState: 'BROWSE_PUJAS', sessionUpdates: {} };
  }

  if (trimmed === 'view_orders' || trimmed.includes('order') || trimmed.includes('status')) {
    return { nextState: 'ORDER_STATUS', sessionUpdates: {} };
  }

  return { nextState: 'MAIN_MENU', sessionUpdates: {} };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const pujaName = session.data?.lastOrderPuja || 'Your Puja';
  const orderId = session.data?.lastOrderId || 'N/A';
  const orderDate = session.data?.lastOrderDate
    ? new Date(session.data.lastOrderDate).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'Pending';

  let message = `🎉 *Booking Confirmed!*\n\n` +
    `📿 *Puja:* ${pujaName}\n` +
    `📅 *Scheduled:* ${orderDate}\n` +
    `🆔 *Order ID:* ${orderId}\n\n` +
    `A certified pandit will be assigned shortly. You'll receive updates here on WhatsApp!\n\n` +
    `🙏 May your prayers be answered.`;

  if (lang !== 'en-IN') {
    try {
      message = await translateText(message.replace(/[🎉📿📅🆔🙏]/g, '').trim(), lang, 'en-IN');
      message = '🎉 ' + message;
    } catch (err) {
      console.error('[BOOKING_CONFIRMED] Translation error:', err.message);
    }
  }

  await sendText(phone, message);

  // Also send action buttons
  await sendButtons(phone, 'What would you like to do next?', [
    { id: 'book_another', title: '📿 Book Another' },
    { id: 'view_orders', title: '📋 View Orders' },
    { id: 'main_menu', title: '🏠 Main Menu' },
  ]);
};

module.exports = { handle, prompt };
