const { SarvamAIClient } = require('sarvamai');
const config = require('../config');

// Singleton client
let client;
function getClient() {
  if (!client) {
    client = new SarvamAIClient({ apiSubscriptionKey: config.sarvamApiKey });
  }
  return client;
}

/**
 * Analyze a puja transcript using Sarvam Chat Completions (sarvam-m model).
 *
 * @param {string} transcript – the plain transcribed text
 * @param {string} pujaType – e.g. "Ganesh Puja", "Satyanarayan Katha"
 * @param {Array<{transcript: string, start_time_seconds: number, end_time_seconds: number, speaker_id: string}>} diarizedEntries – timestamped segments from STT
 * @param {Array} checklist – the confirmed checklist of steps
 * @returns {Promise<object>} – parsed analysis JSON including sections[]
 */
async function analyzeTranscript(transcript, pujaType, diarizedEntries = [], checklist = null) {
  const sarvam = getClient();

  const systemPrompt =
    'You are an expert in Hindu rituals and puja verification. Return ONLY valid JSON, no markdown, no explanation.';

  // Build a compact, readable form of the diarized segments for the prompt
  const segmentsText = diarizedEntries.length > 0
    ? diarizedEntries.map(
        (e) => `[${e.start_time_seconds}s - ${e.end_time_seconds}s] ${e.transcript}`
      ).join('\n')
    : transcript;

  const userPrompt = `Puja Type: ${pujaType}

The pandit himself confirmed he will perform these steps in this order:
${JSON.stringify(checklist, null, 2)}

Timestamped Transcript Segments:
${segmentsText}

Full Transcript:
${transcript}

Analyze the above transcript and return ONLY this JSON (no extra keys, no markdown):
{
  "mantrasDetected": ["...list of mantras found in transcript"],
  "mantrasExpected": ["...list of mantras expected for this puja type"],
  "missingMantras": ["...mantras expected but not found"],
  "ritualStepsVerified": ["...steps verbally confirmed"],
  "ritualStepsMissing": ["...steps expected but not mentioned"],
  "languageDetected": "...",
  "completenessScore": 0-100,
  "authenticityScore": 0-100,
  "fraudFlags": ["...suspicious patterns e.g. repeated audio, no mantra at all, too short"],
  "verdict": "approved" | "rejected" | "review_required",
  "verdictReason": "...",
  "insights": "2-3 sentence summary for the platform admin",
  "sections": [
    {
      "name": "<section name derived from checklist>",
      "detected": true|false,
      "startTime": <start_time_seconds or null>,
      "endTime": <end_time_seconds or null>,
      "summary": "<1-line description of what was found or missing>",
      "status": "verified" | "missing" | "incomplete" | "skipped"
    }
  ]
}

For each step the pandit committed to, search the transcript for the required phrases (Note: look inside the 'verification.requiredPhrases' array for the target phrases).
Check if the minimum duration was met based on timestamps (see 'verification.minimumDurationSeconds').
Return sections array where each entry maps to a pandit checklist module name.

If a critical step is missing → status: "missing"
If a critical step is partially found → status: "incomplete"  
If found → status: "verified"
For non-critical missing steps → status: "skipped" (not penalized)`;

  const response = await sarvam.chat.completions({
    model: 'sarvam-m',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  });

  // Extract the text content from the response
  console.log('[sarvam-chat] Raw response:', JSON.stringify(response, null, 2));
  const rawContent = response.choices?.[0]?.message?.content;

  if (!rawContent) {
    throw new Error('Empty response from Sarvam chat completions');
  }

  console.log('[sarvam-chat] Raw content:', rawContent.substring(0, 200));

  // Try to parse as JSON — strip potential markdown fences if present
  let jsonStr = rawContent.trim();
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }

  // Try to extract JSON from the response if it's mixed with other content
  const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`Response is not JSON. Received: ${rawContent.substring(0, 300)}`);
  }

  const analysis = JSON.parse(jsonMatch[0]);
  return analysis;
}

module.exports = { analyzeTranscript };
