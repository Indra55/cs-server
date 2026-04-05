const { sendButtons, sendText, sendList } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

// Common samagri items for different pujas
const COMMON_SAMAGRI = {
  basic: [
    { id: 'flowers', name: 'Fresh Flowers', essential: true },
    { id: 'incense', name: 'Incense Sticks', essential: true },
    { id: 'lamp', name: 'Oil Lamp', essential: true },
    { id: 'sandalwood', name: 'Sandalwood Paste', essential: false },
    { id: 'kumkum', name: 'Kumkum', essential: false },
    { id: 'turmeric', name: 'Turmeric Powder', essential: false }
  ],
  advanced: [
    { id: 'coconut', name: 'Coconut', essential: true },
    { id: 'betel_leaves', name: 'Betel Leaves', essential: false },
    { id: 'fruits', name: 'Fresh Fruits', essential: false },
    { id: 'sweets', name: 'Sweets/Prasad', essential: true },
    { id: 'water_glass', name: 'Glass of Water', essential: true },
    { id: 'puja_thali', name: 'Puja Thali', essential: true }
  ],
  specialized: [
    { id: 'mango_leaves', name: 'Mango Leaves', essential: false },
    { id: 'durva_grass', name: 'Durva Grass', essential: false },
    { id: 'bel_leaves', name: 'Bel Leaves', essential: false },
    { id: 'rudraksha', name: 'Rudraksha Mala', essential: false },
    { id: 'shivalinga', name: 'Shiva Linga', essential: false },
    { id: 'ghee', name: 'Ghee', essential: false }
  ]
};

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();
  
  if (!session.data.samagriStep) {
    // First step: choose samagri setup type
    if (trimmed === 'basic_setup' || trimmed === 'basic') {
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          samagriSetup: 'basic',
          samagriItems: COMMON_SAMAGRI.basic,
          samagriStep: 'completed'
        }
      };
    } else if (trimmed === 'advanced_setup' || trimmed === 'advanced') {
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          samagriSetup: 'advanced',
          samagriItems: [...COMMON_SAMAGRI.basic, ...COMMON_SAMAGRI.advanced],
          samagriStep: 'completed'
        }
      };
    } else if (trimmed === 'custom' || trimmed === 'manual') {
      return {
        nextState: 'SAMAGRI_SETUP',
        sessionUpdates: {
          samagriSetup: 'custom',
          samagriStep: 'item_selection'
        }
      };
    }
  } else if (session.data.samagriStep === 'item_selection') {
    // Handle custom item selection
    const allItems = [...COMMON_SAMAGRI.basic, ...COMMON_SAMAGRI.advanced, ...COMMON_SAMAGRI.specialized];
    const selectedItems = trimmed.split(/[\s,]+/).map(id => {
      const item = allItems.find(item => item.id === id || item.name.toLowerCase().includes(id));
      return item ? item.id : null;
    }).filter(Boolean);
    
    if (selectedItems.length > 0) {
      const selectedSamagri = allItems.filter(item => selectedItems.includes(item.id));
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          samagriItems: selectedSamagri,
          samagriStep: 'completed'
        }
      };
    }
  }
  
  // Invalid input - re-prompt
  return {
    nextState: 'SAMAGRI_SETUP',
    sessionUpdates: { invalidSamagriAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole;
  const pujaTitle = session.data?.pujaTitle || 'your puja';
  
  let bodyText = '';
  let buttons = [];
  let sections = null;
  
  if (!session.data.samagriStep) {
    // Initial samagri setup selection
    if (role === 'partner') {
      bodyText = `What samagri (ritual items) can you regularly provide for ${pujaTitle}?`;
    } else {
      bodyText = `What samagri arrangement would you prefer for ${pujaTitle}?`;
    }
    
    buttons = [
      { id: 'basic_setup', title: '🪷 Basic Setup' },
      { id: 'advanced_setup', title: '🔱 Advanced Setup' },
      { id: 'custom', title: '⚙️ Custom Selection' }
    ];
  } else if (session.data.samagriStep === 'item_selection') {
    // Custom item selection
    bodyText = 'Select samagri items you can provide/need:\n\nEssential items are marked with *\n\nAvailable items:\n• flowers*\n• incense*\n• lamp*\n• sandalwood\n• kumkum\n• turmeric\n• coconut\n• betel_leaves\n• fruits\n• sweets*\n• water_glass*\n• puja_thali*\n• mango_leaves\n• durva_grass\n• bel_leaves\n• rudraksha\n• shivalinga\n• ghee\n\nEnter item names separated by spaces or commas.';
  }
  
  // Translate if not English
  if (lang !== 'en-IN') {
    try {
      bodyText = await translateText(bodyText, lang, 'en-IN');
      if (buttons.length > 0) {
        const translatedButtons = await Promise.all(
          buttons.map(async btn => ({
            ...btn,
            title: await translateText(btn.title.replace(/[🪷🔱⚙️]/g, '').trim(), lang, 'en-IN')
          }))
        );
        buttons = translatedButtons;
      }
    } catch (err) {
      console.error('[SAMAGRI_SETUP] Translation error, falling back to English:', err.message);
    }
  }
  
  if (session.data?.invalidSamagriAttempt) {
    bodyText = '⚠️ ' + bodyText;
  }
  
  if (buttons.length > 0) {
    await sendButtons(phone, bodyText, buttons);
  } else {
    await sendText(phone, bodyText);
  }
};

module.exports = { handle, prompt };
