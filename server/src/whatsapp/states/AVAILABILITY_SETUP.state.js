const { sendButtons, sendText } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();
  
  if (!session.data.availabilityStep) {
    // First step: set availability preferences
    if (trimmed === 'full_time' || trimmed === 'always') {
      return {
        nextState: 'SAMAGRI_SETUP',
        sessionUpdates: {
          availabilityType: 'full_time',
          availabilityStep: 'completed'
        }
      };
    } else if (trimmed === 'part_time' || trimmed === 'flexible') {
      return {
        nextState: 'AVAILABILITY_SETUP',
        sessionUpdates: {
          availabilityType: 'part_time',
          availabilityStep: 'days_selection'
        }
      };
    } else if (trimmed === 'weekends') {
      return {
        nextState: 'SAMAGRI_SETUP',
        sessionUpdates: {
          availabilityType: 'weekends',
          availabilityStep: 'completed'
        }
      };
    }
  } else if (session.data.availabilityStep === 'days_selection') {
    // Handle days selection
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const selectedDays = trimmed.split(/[\s,]+/).filter(d => days.includes(d));
    
    if (selectedDays.length > 0) {
      return {
        nextState: 'SAMAGRI_SETUP',
        sessionUpdates: {
          availableDays: selectedDays,
          availabilityStep: 'completed'
        }
      };
    }
  }
  
  // Invalid input - re-prompt
  return {
    nextState: 'AVAILABILITY_SETUP',
    sessionUpdates: { invalidAvailabilityAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole;
  
  let bodyText = '';
  let buttons = [];
  
  if (!session.data.availabilityStep) {
    // Initial availability selection
    if (role === 'partner') {
      bodyText = 'What are your availability preferences for performing pujas?';
      buttons = [
        { id: 'full_time', title: '🕐 Full Time' },
        { id: 'part_time', title: '⏰ Part Time' },
        { id: 'weekends', title: '📅 Weekends Only' }
      ];
    } else {
      // For customers, skip availability and go to samagri
      bodyText = 'Setting up your puja requirements...';
      return {
        nextState: 'SAMAGRI_SETUP',
        sessionUpdates: { availabilityStep: 'completed' }
      };
    }
  } else if (session.data.availabilityStep === 'days_selection') {
    // Days selection for part-time
    bodyText = 'Which days are you available? Enter days separated by commas or spaces.\n\nExample: monday wednesday friday\n\nDays: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday';
  }
  
  // Translate if not English
  if (lang !== 'en-IN') {
    try {
      bodyText = await translateText(bodyText, lang, 'en-IN');
      if (buttons.length > 0) {
        const translatedButtons = await Promise.all(
          buttons.map(async btn => ({
            ...btn,
            title: await translateText(btn.title.replace(/[🕐⏰📅]/g, '').trim(), lang, 'en-IN')
          }))
        );
        buttons = translatedButtons;
      }
    } catch (err) {
      console.error('[AVAILABILITY_SETUP] Translation error, falling back to English:', err.message);
    }
  }
  
  if (session.data?.invalidAvailabilityAttempt) {
    bodyText = '⚠️ ' + bodyText;
  }
  
  if (buttons.length > 0) {
    await sendButtons(phone, bodyText, buttons);
  } else {
    await sendText(phone, bodyText);
  }
};

module.exports = { handle, prompt };
