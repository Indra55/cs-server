const { SarvamAIClient, SarvamAIError } = require('sarvamai');
const config = require('../config');

const SUPPORTED_LANGUAGES = {
  'en-IN': 'English',
  'hi-IN': 'Hindi',
  'bn-IN': 'Bengali',
  'ta-IN': 'Tamil',
  'te-IN': 'Telugu',
  'ml-IN': 'Malayalam',
  'kn-IN': 'Kannada',
  'mr-IN': 'Marathi',
  'gu-IN': 'Gujarati',
  'pa-IN': 'Punjabi',
  'od-IN': 'Odia',
  'as-IN': 'Assamese',
  'brx-IN': 'Bodo',
  'doi-IN': 'Dogri',
  'kok-IN': 'Konkani',
  'ks-IN': 'Kashmiri',
  'mai-IN': 'Maithili',
  'mni-IN': 'Manipuri',
  'ne-IN': 'Nepali',
  'sa-IN': 'Sanskrit',
  'sat-IN': 'Santali',
  'sd-IN': 'Sindhi',
  'ur-IN': 'Urdu',
};

// Singleton client
let client;
function getClient() {
  if (!client) {
    client = new SarvamAIClient({ apiSubscriptionKey: config.sarvamApiKey });
  }
  return client;
}

/**
 * Translate text using Sarvam Translate API.
 *
 * @param {string} text – the text to translate
 * @param {string} targetLanguage – BCP-47 language code (e.g. "hi-IN")
 * @param {string} [sourceLanguage="en-IN"] – source language code or "auto"
 * @returns {Promise<string>} – translated text
 */
async function translateText(text, targetLanguage, sourceLanguage = 'en-IN') {
  const sarvam = getClient();

  let resolvedSource = sourceLanguage === 'auto' || !sourceLanguage ? null : sourceLanguage;

  // If source unknown, detect it first
  if (!resolvedSource) {
    const detected = await sarvam.text.identifyLanguage({ input: text });
    resolvedSource = detected.language_code;
    console.log(`[translate] Detected language: ${resolvedSource}`);
  }

  if (resolvedSource === targetLanguage) {
    return text;
  }

  const response = await sarvam.text.translate({
    input: text,
    source_language_code: resolvedSource,
    target_language_code: targetLanguage,
    speaker_gender: 'Male',
    model: 'sarvam-translate:v1',
  });

  return response.translated_text;
}
module.exports = { translateText, SUPPORTED_LANGUAGES };
