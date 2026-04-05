const { sendList, sendText } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

// Load pujas from data
const pujas = require('../../data/pujas.json');

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();
  
  // Check if user selected a puja from list
  const selectedPuja = pujas.pujas.find(p => 
    p.id.toLowerCase() === trimmed || 
    p.title.toLowerCase().includes(trimmed) ||
    trimmed.includes(p.title.toLowerCase().split(' ')[0])
  );
  
  if (selectedPuja) {
    return {
      nextState: 'SCHEDULING',
      sessionUpdates: {
        selectedPuja: selectedPuja,
        pujaTitle: selectedPuja.title
      }
    };
  }
  
  // Invalid selection - re-prompt
  return {
    nextState: 'PUJA_SELECTION',
    sessionUpdates: { invalidPujaAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole;
  
  let bodyText = role === 'partner' 
    ? 'Which pujas can you perform? Select your specialties:'
    : 'Which puja would you like to book?';
  
  // Translate if not English
  if (lang !== 'en-IN') {
    try {
      const translatedBody = await translateText(bodyText, lang, 'en-IN');
      bodyText = translatedBody;
    } catch (err) {
      console.error('[PUJA_SELECTION] Translation error, falling back to English:', err.message);
    }
  }
  
  if (session.data?.invalidPujaAttempt) {
    bodyText = '⚠️ ' + bodyText;
  }
  
  // WhatsApp list: MAX 10 rows total across all sections, title max 24 chars, desc max 72 chars
  const allPujas = pujas.pujas;
  const topPujas = allPujas.slice(0, 5);
  const morePujas = allPujas.slice(5, 10);
  
  const toRow = (puja) => ({
    id: puja.id,
    title: puja.title.substring(0, 24),
    description: `${puja.duration || '60 min'} • ${puja.deity || 'Various'}`.substring(0, 72),
  });

  const sections = [
    { title: 'Popular Pujas', rows: topPujas.map(toRow) },
  ];
  if (morePujas.length > 0) {
    sections.push({ title: 'More Pujas', rows: morePujas.map(toRow) });
  }

  // Add hint about typing puja name for pujas not in the list
  if (allPujas.length > 10) {
    bodyText += `\n\n💡 Not in the list? Type the puja name (e.g. "${allPujas[10]?.title || 'Vastu Shanti'}").`;
  }
  
  await sendList(phone, bodyText, 'Browse Pujas', sections);
};

module.exports = { handle, prompt };
