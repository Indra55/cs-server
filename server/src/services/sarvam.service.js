const { SarvamAIClient } = require('sarvamai');
const config = require('../config');
const { ensureDir } = require('../utils/fileCleanup');

// Singleton client
let client;
function getClient() {
  if (!client) {
    client = new SarvamAIClient({ apiSubscriptionKey: config.sarvamApiKey });
  }
  return client;
}

/**
 * Transcribe an audio file using Sarvam Batch STT.
 *
 * @param {string} audioFilePath – absolute path to the uploaded MP3
 * @returns {Promise<{
 *   transcript: string,
 *   timestamps: { words: string[], start_time_seconds: number[], end_time_seconds: number[] },
 *   diarized_transcript: { entries: Array<{ transcript: string, start_time_seconds: number, end_time_seconds: number, speaker_id: string }> }
 * }>} – full STT output
 */
async function transcribeAudio(audioFilePath) {
  const sarvam = getClient();

  // 1. Create batch STT job
  const job = await sarvam.speechToTextJob.createJob({
    model: 'saaras:v3',
    mode: 'transcribe',
    languageCode: 'unknown',
    withDiarization: true,
    numSpeakers: 2,
  });

  console.log(`[sarvam-stt] Job created: ${job.jobId}`);

  // 2. Upload the audio file
  await job.uploadFiles([audioFilePath]);
  console.log('[sarvam-stt] File uploaded');

  // 3. Start processing
  await job.start();
  console.log('[sarvam-stt] Job started, waiting for completion...');

  // 4. Wait until complete (poll every 5s, timeout 10min)
  // waitUntilComplete returns void — throws on timeout
  await job.waitUntilComplete(5, 600);
  console.log('[sarvam-stt] Job finished');

  // 5. Verify file results
  const fileResults = await job.getFileResults();

  if (fileResults.failed.length > 0 && fileResults.successful.length === 0) {
    throw new Error(`STT job failed: ${fileResults.failed[0]?.error_message}`);
  }

  if (fileResults.successful.length === 0) {
    throw new Error('STT job returned no successful files');
  }

  console.log(`[sarvam-stt] ${fileResults.successful.length} file(s) transcribed successfully`);

  // 6. Download outputs
  ensureDir(config.outputDir);
  await job.downloadOutputs(config.outputDir);
  console.log(`[sarvam-stt] Outputs downloaded to ${config.outputDir}`);

  // 6. Read transcript from downloaded output files
  const fs = require('fs');
  const path = require('path');
  const outputFiles = fs.readdirSync(config.outputDir).filter(f => f.endsWith('.json'));

  if (outputFiles.length === 0) {
    throw new Error('No output files found after STT job completed');
  }

  // Combine transcript and timestamps from all output files
  let transcript = '';
  const allWords = [];
  const allStartTimes = [];
  const allEndTimes = [];
  const allDiarizedEntries = [];

  for (const file of outputFiles) {
    const content = JSON.parse(fs.readFileSync(path.join(config.outputDir, file), 'utf-8'));

    // Plain transcript
    if (content.transcript) {
      transcript += content.transcript + ' ';
    } else if (content.text) {
      transcript += content.text + ' ';
    }

    // Word-level timestamps
    if (content.timestamps) {
      if (Array.isArray(content.timestamps.words)) allWords.push(...content.timestamps.words);
      if (Array.isArray(content.timestamps.start_time_seconds)) allStartTimes.push(...content.timestamps.start_time_seconds);
      if (Array.isArray(content.timestamps.end_time_seconds)) allEndTimes.push(...content.timestamps.end_time_seconds);
    }

    // Diarized transcript entries
    if (content.diarized_transcript && Array.isArray(content.diarized_transcript.entries)) {
      allDiarizedEntries.push(...content.diarized_transcript.entries);
    }
  }

  return {
    transcript: transcript.trim(),
    timestamps: {
      words: allWords,
      start_time_seconds: allStartTimes,
      end_time_seconds: allEndTimes,
    },
    diarized_transcript: {
      entries: allDiarizedEntries,
    },
  };
}

module.exports = { transcribeAudio };
