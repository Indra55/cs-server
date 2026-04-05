const { transcribeAudio } = require('../services/sarvam.service');
const { analyzeTranscript } = require('../services/analysis.service');
const { upsertAnalysis, getAnalysisByOrderId } = require('../services/order_analysis.service');
const { getChecklistByOrderId } = require('../services/pandit_checklist.service');
const { getDefaultChecklist } = require('../data/puja-scripts');
const { translateText, SUPPORTED_LANGUAGES } = require('../services/translate.service');
const { removeFile, cleanDirectory } = require('../utils/fileCleanup');
const { SarvamAIClient, SarvamAIError } = require('sarvamai');
const config = require('../config');

// Singleton Sarvam client for query-video (chat completions)
let _chatClient;
function getChatClient() {
  if (!_chatClient) {
    _chatClient = new SarvamAIClient({ apiSubscriptionKey: config.sarvamApiKey });
  }
  return _chatClient;
}

/**
 * POST /sarvam/analyze-audio
 *
 * Expects multipart form data:
 *   - audio    (file, MP3)
 *   - pujaType (string)
 *   - orderId  (string)
 *
 * Steps:
 *   1. Transcribe with Sarvam Batch STT → returns { transcript, timestamps, diarized_transcript }
 *   2. Analyze + detect sections with Sarvam sarvam-m
 *   3. Upsert result in order_analysis table
 *   4. Return full analysis including sections[]
 */
async function analyzeAudio(req, res) {
  const audioFile = req.file;
  const { pujaType, orderId } = req.body;

  // --- Validation ---
  if (!audioFile) {
    return res.status(400).json({ success: false, error: 'No audio file provided' });
  }
  if (!pujaType) {
    return res.status(400).json({ success: false, error: 'pujaType is required' });
  }
  if (!orderId) {
    return res.status(400).json({ success: false, error: 'orderId is required' });
  }

  let sttResult = null;

  try {
    // --- Step 1: Transcribe with Sarvam Batch STT ---
    console.log(`[analyze-audio] Starting transcription for order ${orderId} ...`);
    sttResult = await transcribeAudio(audioFile.path);
    console.log(`[analyze-audio] Transcription complete (${sttResult.transcript.length} chars, ${sttResult.diarized_transcript.entries.length} diarized segments)`);
  } catch (err) {
    console.error('[analyze-audio] Transcription error:', err);
    return res.status(500).json({
      success: false,
      error: 'Transcription failed',
      details: err.message,
    });
  } finally {
    removeFile(audioFile.path);
  }

  try {
    // --- Step 2: Analyze transcript with sections detection ---
    console.log(`[analyze-audio] Analyzing transcript for puja type: ${pujaType}`);

    const checklistRecord = await getChecklistByOrderId(orderId);
    const checklist = checklistRecord?.confirmed 
      ? checklistRecord.checklist 
      : await getDefaultChecklist(pujaType); // from puja-scripts.js

    const analysis = await analyzeTranscript(
      sttResult.transcript,
      pujaType,
      sttResult.diarized_transcript.entries,
      checklist
    );
    console.log(`[analyze-audio] Analysis complete. Verdict: ${analysis.verdict}, Sections: ${analysis.sections?.length ?? 0}`);

    // --- Step 3: Persist to DB ---
    await upsertAnalysis({
      orderId,
      pujaType,
      fullTranscript: sttResult.transcript,
      timestampedSegments: {
        timestamps: sttResult.timestamps,
        diarized_transcript: sttResult.diarized_transcript,
      },
      checkpoints: analysis.sections || [],
      analysis,
      checklist,
    });
    console.log(`[analyze-audio] Analysis saved to DB for order ${orderId}`);

    return res.status(200).json({
      success: true,
      orderId,
      pujaType,
      transcript: sttResult.transcript,
      analysis,
    });
  } catch (err) {
    console.error('[analyze-audio] Analysis/save error:', err);
    return res.status(500).json({
      success: false,
      error: 'Analysis failed',
      transcript: sttResult?.transcript || '',
      details: err.message,
    });
  } finally {
    cleanDirectory(config.uploadDir);
    cleanDirectory(config.outputDir);
  }
}

/**
 * GET /sarvam/test-pipeline
 * Mocks a full run by injecting a synthetic order, uploading your test-audio,
 * and running the entire Sarvam transcribing + analysis pipeline.
 */
async function testPipeline(req, res) {
  try {
    const pool = require('../db/pool');
    
    // 1. Create a mock customer & partner if they don't exist
    let customerRes = await pool.query("SELECT id FROM users WHERE email = 'test_customer@divineai.com'");
    if (customerRes.rows.length === 0) {
      customerRes = await pool.query(
        "INSERT INTO users (full_name, email, password_hash, role) VALUES ('Mock Customer', 'test_customer@divineai.com', 'fake', 'customer') RETURNING id"
      );
    }
    const customerId = customerRes.rows[0].id;

    let partnerRes = await pool.query("SELECT id FROM users WHERE email = 'test_partner@divineai.com'");
    if (partnerRes.rows.length === 0) {
      partnerRes = await pool.query(
        "INSERT INTO users (full_name, email, password_hash, role) VALUES ('Pandit Mock', 'test_partner@divineai.com', 'fake', 'partner') RETURNING id"
      );
      await pool.query("INSERT INTO partner_profiles (user_id, temple_affiliation, city) VALUES ($1, 'Mock Temple', 'Varanasi')", [partnerRes.rows[0].id]);
    }
    const partnerId = partnerRes.rows[0].id;

    // 2. Create a mock order (if not exists)
    const idempotencyKey = require('crypto').randomUUID();
    let orderRes = await pool.query("SELECT order_id FROM orders WHERE idempotency_key = $1", [idempotencyKey]);
    if (orderRes.rows.length === 0) {
      orderRes = await pool.query(
        `INSERT INTO orders (customer_id, partner_id, puja_type, scheduled_time_utc, status, idempotency_key) 
         VALUES ($1, $2, 'Satyanarayan Katha', NOW() - INTERVAL '1 day', 'completed', $3) RETURNING order_id`,
        [customerId, partnerId, idempotencyKey]
      );
    }
    const orderId = orderRes.rows[0].order_id;
    const pujaType = "Satyanarayan Katha";

    // 3. Locate local test audio
    const fs = require('fs');
    const appPath = require('path');
    const audioPath = appPath.resolve(__dirname, '../../../test-audio/satyanarayan.mp3');
    
    if (!fs.existsSync(audioPath)) {
      return res.status(404).json({ success: false, message: `Test audio not found at ${audioPath}` });
    }

    console.log(`[test-pipeline] Firing transcript for Order ${orderId}...`);
    
    // 4. Run STT
    const sttResult = await transcribeAudio(audioPath);
    console.log(`[test-pipeline] Transcribed ${sttResult.transcript.length} chars...`);

    // 5. Run Analyzer
    const checklist = await getDefaultChecklist(pujaType);
    const analysis = await analyzeTranscript(
      sttResult.transcript,
      pujaType,
      sttResult.diarized_transcript.entries,
      checklist
    );
    console.log(`[test-pipeline] Analysis complete!`);

    // 6. DB Persist
    await upsertAnalysis({
      orderId,
      pujaType,
      fullTranscript: sttResult.transcript,
      timestampedSegments: {
        timestamps: sttResult.timestamps,
        diarized_transcript: sttResult.diarized_transcript,
      },
      checkpoints: analysis.sections || [],
      analysis,
      checklist,
    });

    return res.status(200).json({
      success: true,
      message: "Test pipeline ran successfully. Check the Admin Dashboard to see the populated order!",
      orderId,
      analysis
    });

  } catch (error) {
    console.error("[test-pipeline] Error:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
}

/**
 * POST /sarvam/query-video
 *
 * Body: { orderId: string, question: string }
 *
 * Fetches the stored transcript + timestamped segments for an order from DB,
 * then asks sarvam-m to answer a natural-language question and return the
 * relevant timestamp.
 */
async function queryVideo(req, res) {
  const { orderId, question } = req.body;

  if (!orderId) {
    return res.status(400).json({ success: false, error: 'orderId is required' });
  }
  if (!question || typeof question !== 'string' || question.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'question is required and must be non-empty' });
  }

  // --- Fetch stored analysis ---
  let record;
  try {
    record = await getAnalysisByOrderId(orderId);
  } catch (err) {
    console.error('[query-video] DB fetch error:', err);
    return res.status(500).json({ success: false, error: 'Failed to fetch analysis', details: err.message });
  }

  if (!record) {
    return res.status(404).json({ success: false, error: 'No analysis found for this order' });
  }

  // Build a readable segment list from stored JSONB
  const storedSegments = record.timestamped_segments || {};
  const diarizedEntries = storedSegments.diarized_transcript?.entries || [];
  const segmentsText = diarizedEntries.length > 0
    ? diarizedEntries
        .map((e) => `[${e.start_time_seconds}s - ${e.end_time_seconds}s] ${e.transcript}`)
        .join('\n')
    : record.full_transcript || '(no segments available)';

  const systemPrompt =
    'You are analyzing a puja ritual transcript. Return ONLY valid JSON, no markdown, no explanation.';

  const userPrompt = `You are analyzing a puja ritual transcript. Given the question and the full timestamped transcript below, answer the question and identify the exact timestamp in the video where the relevant moment occurs.

Transcript segments (each has start_time_seconds, end_time_seconds, text):
${segmentsText}

Question: ${question.trim()}

Return ONLY this JSON:
{
  "answer": "clear answer to the question",
  "timestamp": <number in seconds or null>,
  "excerpt": "the exact transcript text most relevant to this answer",
  "confidence": "high" | "medium" | "low"
}

If the answer cannot be found in the transcript, set timestamp to null and explain in answer.`;

  try {
    const sarvam = getChatClient();
    const response = await sarvam.chat.completions({
      model: 'sarvam-m',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    });

    const rawContent = response.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new Error('Empty response from Sarvam chat completions');
    }

    // Strip markdown fences if present and extract JSON
    let jsonStr = rawContent.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error(`Response is not JSON. Received: ${rawContent.substring(0, 300)}`);
    }

    const result = JSON.parse(jsonMatch[0]);

    return res.status(200).json({
      success: true,
      orderId,
      question: question.trim(),
      answer: result.answer,
      timestamp: result.timestamp,
      excerpt: result.excerpt,
      confidence: result.confidence,
    });
  } catch (err) {
    console.error('[query-video] Sarvam error:', err);
    return res.status(500).json({
      success: false,
      error: 'Query failed',
      details: err.message,
    });
  }
}

/**
 * POST /sarvam/translate
 *
 * Expects JSON body:
 *   - text (string, required, max 1000 chars)
 *   - targetLanguage (string, required, must be in SUPPORTED_LANGUAGES)
 *   - sourceLanguage (string, optional, defaults to "en-IN")
 *   - orderId (string, optional)
 */
async function translate(req, res) {
  const { text, targetLanguage, sourceLanguage = 'en-IN', orderId } = req.body;

  // --- Validation ---
  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ success: false, error: 'text is required and must be non-empty' });
  }

  if (text.length > 1000) {
    return res.status(400).json({ success: false, error: 'Text exceeds 1000 character limit' });
  }

  if (!targetLanguage) {
    return res.status(400).json({ success: false, error: 'targetLanguage is required' });
  }

  if (!SUPPORTED_LANGUAGES[targetLanguage]) {
    return res.status(400).json({
      success: false,
      error: 'Unsupported language',
      supported: SUPPORTED_LANGUAGES,
    });
  }

  // Validate sourceLanguage if provided (allow "auto")
  if (sourceLanguage !== 'auto' && !SUPPORTED_LANGUAGES[sourceLanguage]) {
    return res.status(400).json({
      success: false,
      error: 'Unsupported source language',
      supported: { auto: 'Auto-detect', ...SUPPORTED_LANGUAGES },
    });
  }

  try {
    console.log(`[translate] Translating ${text.length} chars: ${sourceLanguage} → ${targetLanguage}`);
    const translatedText = await translateText(text, targetLanguage, sourceLanguage);
    console.log(`[translate] Translation complete (${translatedText.length} chars)`);

    return res.status(200).json({
      success: true,
      orderId: orderId || null,
      sourceLanguage,
      targetLanguage,
      targetLanguageName: SUPPORTED_LANGUAGES[targetLanguage],
      originalText: text,
      translatedText,
    });
  } catch (err) {
    console.error('[translate] Translation error:', err);

    if (err instanceof SarvamAIError) {
      return res.status(500).json({
        success: false,
        error: 'Translation failed',
        statusCode: err.statusCode,
        details: err.message,
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Translation failed',
      details: err.message,
    });
  }
}

/**
 * GET /sarvam/languages
 *
 * Returns the supported languages map.
 */
function getSupportedLanguages(_req, res) {
  return res.status(200).json({
    success: true,
    languages: SUPPORTED_LANGUAGES,
  });
}

module.exports = { analyzeAudio, queryVideo, translate, getSupportedLanguages, testPipeline };
