const { sendButtons, sendText } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');

const ROLES = {
  'role_partner': { role: 'partner', nextState: 'AI_ONBOARDING' },
  'role_customer': { role: 'customer', nextState: 'CUSTOMER_ONBOARDING' },
};

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();

  // Check button reply IDs
  if (ROLES[trimmed]) {
    return {
      nextState: ROLES[trimmed].nextState,
      sessionUpdates: {
        selectedRole: ROLES[trimmed].role,
      }
    };
  }

  // Try matching by text input (user might type "pandit" or "customer")
  if (trimmed.includes('pandit') || trimmed.includes('partner') || trimmed.includes('priest')) {
    return {
      nextState: 'AI_ONBOARDING',
      sessionUpdates: { selectedRole: 'partner' }
    };
  }

  if (trimmed.includes('customer') || trimmed.includes('client') || trimmed.includes('devotee') || trimmed.includes('user')) {
    return {
      nextState: 'CUSTOMER_ONBOARDING',
      sessionUpdates: { selectedRole: 'customer' }
    };
  }

  // Invalid — re-prompt
  return {
    nextState: 'ROLE_SELECT',
    sessionUpdates: { invalidRoleAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';

  let bodyText = 'How would you like to use DeepArchana?';
  let partnerLabel = '🙏 Pandit Partner';
  let customerLabel = '👤 Customer';

  // Translate if not English
  if (lang !== 'en-IN') {
    try {
      const [translatedBody, translatedPartner, translatedCustomer] = await Promise.all([
        translateText(bodyText, lang, 'en-IN'),
        translateText('Pandit Partner', lang, 'en-IN'),
        translateText('Customer', lang, 'en-IN'),
      ]);
      bodyText = translatedBody;
      partnerLabel = `🙏 ${translatedPartner}`;
      customerLabel = `👤 ${translatedCustomer}`;
    } catch (err) {
      console.error('[ROLE_SELECT] Translation error, falling back to English:', err.message);
    }
  }

  if (session.data?.invalidRoleAttempt) {
    bodyText = '⚠️ ' + bodyText;
  }

  // WhatsApp button titles max 20 chars — truncate if needed
  await sendButtons(phone, bodyText, [
    { id: 'role_partner', title: partnerLabel.substring(0, 20) },
    { id: 'role_customer', title: customerLabel.substring(0, 20) },
  ]);
};

module.exports = { handle, prompt };
