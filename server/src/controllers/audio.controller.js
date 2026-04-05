const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const fs = require('fs');
const path = require('path');
const { pipeline } = require('stream/promises');
const crypto = require('crypto');

// Point fluent-ffmpeg at the bundled binary
ffmpeg.setFfmpegPath(ffmpegPath);

const s3 = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.AWS_S3_BUCKET;

/**
 * POST /audio/extract
 * Body: { videoKey: "path/to/video.mp4", audioKey?: "path/to/output.mp3" }
 *
 * Downloads the video from S3, extracts audio as MP3, uploads it back to S3.
 */
const extractAudio = async (req, res, next) => {
  const { videoKey, audioKey } = req.body;

  if (!videoKey) {
    return res.status(400).json({
      success: false,
      message: 'videoKey is required',
      data: null,
    });
  }

  // Build a unique temp directory for this request
  const tmpId = crypto.randomUUID();
  const tmpDir = path.join(__dirname, '..', '..', 'tmp', tmpId);
  fs.mkdirSync(tmpDir, { recursive: true });

  const videoExt = path.extname(videoKey) || '.mp4';
  const tmpVideoPath = path.join(tmpDir, `input${videoExt}`);
  const tmpAudioPath = path.join(tmpDir, 'output.mp3');

  // Default output key: same path as video but with .mp3 extension
  const outputKey =
    audioKey || videoKey.replace(/\.[^/.]+$/, '') + '.mp3';

  try {
    // 1. Download video from S3
    console.log(`[audio] Downloading s3://${BUCKET}/${videoKey}`);
    const getCmd = new GetObjectCommand({ Bucket: BUCKET, Key: videoKey });
    const { Body } = await s3.send(getCmd);

    await pipeline(Body, fs.createWriteStream(tmpVideoPath));
    console.log(`[audio] Downloaded to ${tmpVideoPath}`);

    // 2. Extract audio with ffmpeg
    await new Promise((resolve, reject) => {
      ffmpeg(tmpVideoPath)
        .noVideo()
        .audioCodec('libmp3lame')
        .audioBitrate(192)
        .format('mp3')
        .on('start', (cmd) => console.log(`[audio] ffmpeg command: ${cmd}`))
        .on('progress', (p) => {
          if (p.percent) console.log(`[audio] progress: ${Math.round(p.percent)}%`);
        })
        .on('error', (err) => reject(err))
        .on('end', () => resolve())
        .save(tmpAudioPath);
    });

    console.log(`[audio] Extraction complete: ${tmpAudioPath}`);

    // 3. Upload MP3 back to S3
    const audioBuffer = fs.readFileSync(tmpAudioPath);
    const putCmd = new PutObjectCommand({
      Bucket: BUCKET,
      Key: outputKey,
      Body: audioBuffer,
      ContentType: 'audio/mpeg',
    });

    await s3.send(putCmd);
    console.log(`[audio] Uploaded to s3://${BUCKET}/${outputKey}`);

    return res.status(200).json({
      success: true,
      message: 'Audio extracted and uploaded successfully',
      data: {
        videoKey,
        audioKey: outputKey,
        bucket: BUCKET,
      },
    });
  } catch (err) {
    console.error('[audio] Error:', err);
    return next(err);
  } finally {
    // Cleanup temp files
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      console.log(`[audio] Cleaned up ${tmpDir}`);
    } catch (_) {
      // ignore cleanup errors
    }
  }
};

module.exports = { extractAudio };
