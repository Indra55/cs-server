const { sendText } = require('../whatsapp.utils');

const handle = async (input, session) => {
  // Any input in GREETING transitions to LANGUAGE_SELECT
  return {
    nextState: 'LANGUAGE_SELECT',
    sessionUpdates: {}
  };
};

const prompt = async (phone, session) => {
  await sendText(phone, "🙏 Welcome to DeepArchana!\n\nLet's get you set up. First, please select your preferred language.");
};

module.exports = { handle, prompt };
