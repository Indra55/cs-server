const { sendList, sendText } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');
const pool = require('../../db/pool');

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();

  // "back" goes to main menu
  if (trimmed === 'back' || trimmed === 'menu') {
    return { nextState: 'MAIN_MENU', sessionUpdates: {} };
  }

  // Try to match a puja from the registry
  try {
    const result = await pool.query(
      'SELECT id, name, category, default_duration_min, deity, description FROM puja_registry WHERE is_active = true ORDER BY name'
    );
    const pujas = result.rows;

    const selectedPuja = pujas.find(p =>
      p.id.toString() === trimmed ||
      p.name.toLowerCase() === trimmed ||
      p.name.toLowerCase().includes(trimmed) ||
      trimmed.includes(p.name.toLowerCase().split(' ')[0])
    );

    if (selectedPuja) {
      return {
        nextState: 'BOOK_PUJA',
        sessionUpdates: {
          bookingPuja: selectedPuja,
          bookingPujaName: selectedPuja.name,
          bookingPujaId: selectedPuja.id,
          bookingPujaDuration: selectedPuja.default_duration_min,
          bookingPujaDeity: selectedPuja.deity,
          bookingMessages: null, // Reset AI conversation for new booking
        }
      };
    }
  } catch (err) {
    console.error('[BROWSE_PUJAS] DB error:', err.message);
  }

  // Invalid selection
  return { nextState: 'BROWSE_PUJAS', sessionUpdates: { invalidBrowseAttempt: true } };
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';

  let bodyText = '📿 Browse our puja catalog and select one to book.\n\nOr type "back" to return to main menu.';

  // Fetch pujas from DB
  let pujas = [];
  try {
    const result = await pool.query(
      'SELECT id, name, category, default_duration_min, deity, description FROM puja_registry WHERE is_active = true ORDER BY name'
    );
    pujas = result.rows;
  } catch (err) {
    console.error('[BROWSE_PUJAS] DB fetch error:', err.message);
    // Fallback to JSON data
    const pujaData = require('../../data/pujas.json');
    pujas = pujaData.pujas.map(p => ({
      id: p.id,
      name: p.title,
      category: p.category,
      default_duration_min: parseInt(p.duration) || 60,
      deity: p.deity,
      description: p.description,
    }));
  }

  if (pujas.length === 0) {
    await sendText(phone, '🙏 No pujas are currently available. Please try again later.\n\nType "back" to return to the menu.');
    return;
  }

  if (lang !== 'en-IN') {
    try {
      bodyText = await translateText(bodyText.replace(/📿/g, '').trim(), lang, 'en-IN');
      bodyText = '📿 ' + bodyText;
    } catch (err) {
      console.error('[BROWSE_PUJAS] Translation error:', err.message);
    }
  }

  if (session.data?.invalidBrowseAttempt) {
    bodyText = '⚠️ Please select a puja from the list.\n\n' + bodyText;
  }

  // Group pujas by category for WhatsApp list
  const categories = {};
  pujas.forEach(p => {
    const cat = p.category || 'General';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(p);
  });

  // WhatsApp list max 10 rows total, so take top ones
  const sections = [];
  let totalRows = 0;
  for (const [cat, items] of Object.entries(categories)) {
    if (totalRows >= 10) break;
    const rows = items.slice(0, 10 - totalRows).map(p => ({
      id: p.name,
      title: p.name.substring(0, 24),
      description: `${p.default_duration_min || 60} min • ${p.deity || 'Various'}`,
    }));
    sections.push({ title: cat.charAt(0).toUpperCase() + cat.slice(1), rows });
    totalRows += rows.length;
  }

  await sendList(phone, bodyText, 'Browse Pujas', sections, '🔱 Puja Catalog');
};

module.exports = { handle, prompt };
