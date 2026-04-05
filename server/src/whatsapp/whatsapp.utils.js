const axios = require('axios');

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;

const getBaseUrl = () => `https://graph.facebook.com/v19.0/${PHONE_NUMBER_ID}/messages`;
const getHeaders = () => ({
  Authorization: `Bearer ${WHATSAPP_TOKEN}`,
  'Content-Type': 'application/json',
});

const formatPhone = (phone) => {
  if (!phone) return phone;
  // Remove all non-digits
  let cleaned = phone.toString().replace(/\D/g, '');
  // If it's 10 digits, assume India (91)
  if (cleaned.length === 10) {
    cleaned = '91' + cleaned;
  }
  return cleaned;
};

const sendWhatsAppMessage = async (data) => {
  try {
    if (data.to) {
      data.to = formatPhone(data.to);
    }
    const response = await axios.post(getBaseUrl(), data, { headers: getHeaders() });
    return response.data;
  } catch (error) {
    console.error(
      'WhatsApp API Error:',
      error.response ? JSON.stringify(error.response.data, null, 2) : error.message
    );
    throw error;
  }
};

const sendText = async (phone, text) => {
  return sendWhatsAppMessage({
    messaging_product: 'whatsapp',
    to: phone,
    type: 'text',
    text: { body: text },
  });
};

const sendButtons = async (phone, bodyText, buttons) => {
  // fallback: if buttons.length > 3, auto-send List instead
  if (buttons.length > 3) {
    const sections = [
      {
        title: 'Options',
        rows: buttons.map((b) => ({ id: b.id, title: b.title })),
      },
    ];
    return sendList(phone, bodyText, 'View Options', sections, 'Choose an option');
  }

  return sendWhatsAppMessage({
    messaging_product: 'whatsapp',
    to: phone,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText },
      action: {
        buttons: buttons.map((btn) => ({
          type: 'reply',
          reply: { id: btn.id, title: btn.title },
        })),
      },
    },
  });
};

const sendList = async (phone, bodyText, buttonLabel, sections, headerText = null) => {
  const interactive = {
    type: 'list',
    body: { text: bodyText },
    action: {
      button: buttonLabel,
      sections: sections,
    },
  };

  if (headerText) {
    interactive.header = { type: 'text', text: headerText };
  }

  return sendWhatsAppMessage({
    messaging_product: 'whatsapp',
    to: phone,
    type: 'interactive',
    interactive,
  });
};

const sendImage = async (phone, imageUrl, caption = '') => {
  return sendWhatsAppMessage({
    messaging_product: 'whatsapp',
    to: phone,
    type: 'image',
    image: {
      link: imageUrl,
      caption: caption,
    },
  });
};

module.exports = {
  sendText,
  sendButtons,
  sendList,
  sendImage,
};
