const { sendList } = require('../whatsapp.utils');

// All 22 Sarvam-supported languages
const LANGUAGES = [
  { code: 'en-IN', label: 'English' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'ml-IN', label: 'മലയാളം (Malayalam)' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'od-IN', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as-IN', label: 'অসমীয়া (Assamese)' },
  { code: 'ur-IN', label: 'اردو (Urdu)' },
  { code: 'ne-IN', label: 'नेपाली (Nepali)' },
  { code: 'sa-IN', label: 'संस्कृतम् (Sanskrit)' },
  { code: 'mai-IN', label: 'मैथिली (Maithili)' },
  { code: 'kok-IN', label: 'कोंकणी (Konkani)' },
  { code: 'doi-IN', label: 'डोगरी (Dogri)' },
  { code: 'sd-IN', label: 'سنڌي (Sindhi)' },
  { code: 'ks-IN', label: 'कॉशुर (Kashmiri)' },
  { code: 'mni-IN', label: 'মৈতৈলোন (Manipuri)' },
  { code: 'sat-IN', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)' },
  { code: 'brx-IN', label: 'बर\' (Bodo)' },
];

// Build a lookup map for validation
const LANGUAGE_MAP = {};
LANGUAGES.forEach(l => { LANGUAGE_MAP[l.code] = l.label; });

const handle = async (input, session) => {
  const trimmed = input.trim();

  // Check if the input matches a language code
  if (LANGUAGE_MAP[trimmed]) {
    return {
      nextState: 'ROLE_SELECT',
      sessionUpdates: {
        selectedLanguage: trimmed,
        selectedLanguageLabel: LANGUAGE_MAP[trimmed],
      }
    };
  }

  // Also try matching by label (user might type "Hindi" instead of clicking)
  const match = LANGUAGES.find(l =>
    l.label.toLowerCase().includes(trimmed.toLowerCase()) ||
    trimmed.toLowerCase().includes(l.label.split(' ')[0].toLowerCase())
  );

  if (match) {
    return {
      nextState: 'ROLE_SELECT',
      sessionUpdates: {
        selectedLanguage: match.code,
        selectedLanguageLabel: match.label,
      }
    };
  }

  // Invalid selection — re-prompt
  return {
    nextState: 'LANGUAGE_SELECT',
    sessionUpdates: { invalidLanguageAttempt: true }
  };
};

const prompt = async (phone, session) => {
  // WhatsApp interactive list: max 10 rows TOTAL
  const top10 = LANGUAGES.slice(0, 10);
  const toRow = (l) => ({ id: l.code, title: l.label.substring(0, 24) });

  const sections = [
    { title: 'Select Language', rows: top10.map(toRow) },
  ];

  const bodyText = session.data?.invalidLanguageAttempt
    ? '⚠️ Please select a language from the list, or type your language name (e.g. Odia, Urdu, Nepali, Assamese, Sanskrit, Maithili, Konkani, Dogri, Sindhi, Kashmiri, Manipuri, Santali, Bodo).'
    : '🙏 Welcome to DeepArchana!\n\nPlease choose your preferred language.\n\nNot in the list? Just type your language name!';

  await sendList(phone, bodyText, 'Select Language', sections, 'Choose Language');
};

module.exports = { handle, prompt, LANGUAGES, LANGUAGE_MAP };
