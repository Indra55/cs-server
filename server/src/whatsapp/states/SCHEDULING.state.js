const { sendButtons, sendText, sendList } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();
  
  // Handle different scheduling steps
  if (!session.data.schedulingStep) {
    // First step: choose scheduling type
    if (trimmed === 'schedule_now' || trimmed === 'instant') {
      return {
        nextState: 'AVAILABILITY_SETUP',
        sessionUpdates: {
          schedulingType: 'instant',
          schedulingStep: 'completed'
        }
      };
    } else if (trimmed === 'schedule_later' || trimmed === 'advance') {
      return {
        nextState: 'SCHEDULING',
        sessionUpdates: {
          schedulingType: 'advance',
          schedulingStep: 'date_selection'
        }
      };
    }
  } else if (session.data.schedulingStep === 'date_selection') {
    // Handle date selection
    if (trimmed.match(/^\d{1,2}$/)) {
      const day = parseInt(trimmed);
      if (day >= 1 && day <= 31) {
        return {
          nextState: 'SCHEDULING',
          sessionUpdates: {
            selectedDay: day,
            schedulingStep: 'time_selection'
          }
        };
      }
    } else if (trimmed === 'today' || trimmed === 'tomorrow') {
      return {
        nextState: 'SCHEDULING',
        sessionUpdates: {
          selectedDay: trimmed,
          schedulingStep: 'time_selection'
        }
      };
    }
  } else if (session.data.schedulingStep === 'time_selection') {
    // Handle time selection
    if (trimmed.match(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)) {
      return {
        nextState: 'AVAILABILITY_SETUP',
        sessionUpdates: {
          selectedTime: trimmed,
          schedulingStep: 'completed'
        }
      };
    } else if (trimmed.match(/^(morning|afternoon|evening)$/)) {
      const timeMap = {
        morning: '09:00',
        afternoon: '14:00', 
        evening: '18:00'
      };
      return {
        nextState: 'AVAILABILITY_SETUP',
        sessionUpdates: {
          selectedTime: timeMap[trimmed],
          schedulingStep: 'completed'
        }
      };
    }
  }
  
  // Invalid input - re-prompt
  return {
    nextState: 'SCHEDULING',
    sessionUpdates: { invalidSchedulingAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole;
  
  let bodyText = '';
  let buttons = [];
  let sections = null;
  
  if (!session.data.schedulingStep) {
    // Initial scheduling type selection
    bodyText = role === 'partner'
      ? 'How would you like to set your availability?'
      : 'When would you like to schedule the puja?';
    
    buttons = [
      { id: 'schedule_now', title: '📅 Available Now' },
      { id: 'schedule_later', title: '⏰ Schedule Later' }
    ];
  } else if (session.data.schedulingStep === 'date_selection') {
    // Date selection — max 10 rows
    bodyText = 'Which date would you prefer?\n\nOr type a date like "15" or "25".';
    
    const today = new Date();
    const dateRows = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
      dateRows.push({
        id: i === 0 ? 'today' : i === 1 ? 'tomorrow' : String(d.getDate()),
        title: label.substring(0, 24),
        description: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
      });
    }
    
    sections = [
      { title: 'Select Date', rows: dateRows }
    ];
  } else if (session.data.schedulingStep === 'time_selection') {
    // Time selection — max 10 rows
    bodyText = 'What time works best for you?\n\nOr type a time like "10:30".';
    
    sections = [
      {
        title: 'Quick Slots',
        rows: [
          { id: 'morning', title: '🌅 Morning', description: '9:00 AM - 12:00 PM' },
          { id: 'afternoon', title: '☀️ Afternoon', description: '2:00 PM - 5:00 PM' },
          { id: 'evening', title: '🌇 Evening', description: '6:00 PM - 9:00 PM' }
        ]
      },
      {
        title: 'Specific Time',
        rows: [
          { id: '09:00', title: '9:00 AM' },
          { id: '10:00', title: '10:00 AM' },
          { id: '11:00', title: '11:00 AM' },
          { id: '14:00', title: '2:00 PM' },
          { id: '16:00', title: '4:00 PM' },
          { id: '18:00', title: '6:00 PM' },
          { id: '20:00', title: '8:00 PM' }
        ]
      }
    ];
  }
  
  // Translate if not English
  if (lang !== 'en-IN') {
    try {
      bodyText = await translateText(bodyText, lang, 'en-IN');
      if (buttons.length > 0) {
        const translatedButtons = await Promise.all(
          buttons.map(async btn => ({
            ...btn,
            title: await translateText(btn.title.replace(/[📅⏰]/g, '').trim(), lang, 'en-IN')
          }))
        );
        buttons = translatedButtons;
      }
    } catch (err) {
      console.error('[SCHEDULING] Translation error, falling back to English:', err.message);
    }
  }
  
  if (session.data?.invalidSchedulingAttempt) {
    bodyText = '⚠️ ' + bodyText;
  }
  
  if (buttons.length > 0) {
    await sendButtons(phone, bodyText, buttons);
  } else if (sections) {
    await sendList(phone, bodyText, 'Select Option', sections);
  } else {
    await sendText(phone, bodyText);
  }
};

module.exports = { handle, prompt };
