const { sendButtons, sendText, sendList } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');

// Major Indian cities with their states
const MAJOR_CITIES = [
  { id: 'delhi', name: 'Delhi', state: 'Delhi NCR' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra' },
  { id: 'bangalore', name: 'Bangalore', state: 'Karnataka' },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu' },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal' },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana' },
  { id: 'pune', name: 'Pune', state: 'Maharashtra' },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat' },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan' },
  { id: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh' },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh' },
  { id: 'ayodhya', name: 'Ayodhya', state: 'Uttar Pradesh' },
  { id: 'vrindavan', name: 'Vrindavan', state: 'Uttar Pradesh' },
  { id: 'haridwar', name: 'Haridwar', state: 'Uttarakhand' },
  { id: 'rishikesh', name: 'Rishikesh', state: 'Uttarakhand' }
];

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();
  
  if (!session.data.locationStep) {
    // First step: choose location preference type
    if (trimmed === 'in_person' || trimmed === 'physical') {
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          serviceType: 'in_person',
          locationStep: 'city_selection'
        }
      };
    } else if (trimmed === 'online' || trimmed === 'virtual') {
      return {
        nextState: 'FINAL_REVIEW',
        sessionUpdates: {
          serviceType: 'online',
          locationStep: 'completed'
        }
      };
    } else if (trimmed === 'both') {
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          serviceType: 'both',
          locationStep: 'city_selection'
        }
      };
    }
  } else if (session.data.locationStep === 'city_selection') {
    // Handle city selection
    const selectedCity = MAJOR_CITIES.find(city => 
      city.id === trimmed || 
      city.name.toLowerCase() === trimmed ||
      trimmed.includes(city.name.toLowerCase())
    );
    
    if (selectedCity) {
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          preferredCity: selectedCity,
          locationStep: 'radius_selection'
        }
      };
    } else if (trimmed.match(/^[a-zA-Z\s]+$/)) {
      // Custom city name
      return {
        nextState: 'LOCATION_PREFERENCES',
        sessionUpdates: {
          customCity: trimmed,
          locationStep: 'radius_selection'
        }
      };
    }
  } else if (session.data.locationStep === 'radius_selection') {
    // Handle service radius selection
    const radius = parseInt(trimmed);
    if (!isNaN(radius) && radius >= 1 && radius <= 100) {
      return {
        nextState: 'FINAL_REVIEW',
        sessionUpdates: {
          serviceRadius: radius,
          locationStep: 'completed'
        }
      };
    } else if (trimmed === 'city_only' || trimmed === 'local') {
      return {
        nextState: 'FINAL_REVIEW',
        sessionUpdates: {
          serviceRadius: 0,
          locationStep: 'completed'
        }
      };
    }
  }
  
  // Invalid input - re-prompt
  return {
    nextState: 'LOCATION_PREFERENCES',
    sessionUpdates: { invalidLocationAttempt: true }
  };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';
  const role = session.data?.selectedRole;
  
  let bodyText = '';
  let buttons = [];
  let sections = null;
  
  if (!session.data.locationStep) {
    // Initial service type selection
    if (role === 'partner') {
      bodyText = 'How would you like to offer your puja services?';
    } else {
      bodyText = 'How would you prefer to receive the puja service?';
    }
    
    buttons = [
      { id: 'in_person', title: '🏛️ In Person' },
      { id: 'online', title: '💻 Online' },
      { id: 'both', title: '🔄 Both Options' }
    ];
  } else if (session.data.locationStep === 'city_selection') {
    // City selection — max 10 rows total
    bodyText = 'Which city is your primary service location?\n\nNot listed? Just type your city name!';
    
    sections = [
      {
        title: 'Spiritual Cities',
        rows: MAJOR_CITIES.filter(city => 
          ['varanasi', 'ayodhya', 'vrindavan', 'haridwar', 'rishikesh'].includes(city.id)
        ).map(city => ({
          id: city.id, title: city.name, description: city.state
        }))
      },
      {
        title: 'Major Cities',
        rows: MAJOR_CITIES.filter(city => 
          !['varanasi', 'ayodhya', 'vrindavan', 'haridwar', 'rishikesh'].includes(city.id)
        ).slice(0, 5).map(city => ({
          id: city.id, title: city.name, description: city.state
        }))
      }
    ];
  } else if (session.data.locationStep === 'radius_selection') {
    // Service radius selection
    bodyText = 'What is your service radius?';
    
    buttons = [
      { id: 'city_only', title: '📍 City Only' },
      { id: '5', title: '5 km' },
      { id: '10', title: '10 km' },
      { id: '25', title: '25 km' },
      { id: '50', title: '50 km' }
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
            title: await translateText(btn.title.replace(/[🏛️💻🔄📍]/g, '').trim(), lang, 'en-IN')
          }))
        );
        buttons = translatedButtons;
      }
    } catch (err) {
      console.error('[LOCATION_PREFERENCES] Translation error, falling back to English:', err.message);
    }
  }
  
  if (session.data?.invalidLocationAttempt) {
    bodyText = '⚠️ ' + bodyText;
  }
  
  if (buttons.length > 0) {
    await sendButtons(phone, bodyText, buttons);
  } else if (sections) {
    await sendList(phone, bodyText, 'Select City', sections);
  } else {
    await sendText(phone, bodyText);
  }
};

module.exports = { handle, prompt };
