/**
 * Pure functions that return WhatsApp JSON payloads.
 * These can be used to construct the message payloads sent via whatsapp.utils.js
 */

const buildTextPayload = (phone, text) => ({
  messaging_product: 'whatsapp',
  to: phone,
  type: 'text',
  text: { body: text },
});

const buildButtonsPayload = (phone, bodyText, buttons) => ({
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

const buildListPayload = (phone, bodyText, buttonLabel, sections, headerText = null) => {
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

  return {
    messaging_product: 'whatsapp',
    to: phone,
    type: 'interactive',
    interactive,
  };
};

module.exports = {
  buildTextPayload,
  buildButtonsPayload,
  buildListPayload
};
