const express = require('express');
const multer = require('multer');
const path = require('path');
const { ensureDir } = require('../utils/fileCleanup');
const { analyzeAudio, queryVideo, translate, getSupportedLanguages } = require('../controllers/sarvam.controller');

const router = express.Router();

// Ensure upload directory exists
const uploadDir = '/tmp/uploads';
ensureDir(uploadDir);

// Configure multer for MP3 uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB max
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['audio/mpeg', 'audio/mp3', 'audio/x-mpeg', 'audio/x-mp3', 'application/octet-stream'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedMimes.includes(file.mimetype) || ext === '.mp3') {
      cb(null, true);
    } else {
      cb(new Error(`Invalid file type: ${file.mimetype}. Only MP3 files are accepted.`));
    }
  },
});

// POST /sarvam/analyze-audio
router.post('/analyze-audio', upload.single('audio'), analyzeAudio);

// POST /sarvam/query-video
router.post('/query-video', queryVideo);

// POST /sarvam/translate
router.post('/translate', translate);

// GET /sarvam/languages
router.get('/languages', getSupportedLanguages);

// GET /sarvam/test-pipeline
router.get('/test-pipeline', require('../controllers/sarvam.controller').testPipeline);

module.exports = router;
