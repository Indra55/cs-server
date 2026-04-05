const express = require('express');
const { extractAudio } = require('../controllers/audio.controller');

const router = express.Router();

// POST /audio/extract  — extract audio from an S3 video and upload MP3 back
router.post('/extract', extractAudio);

module.exports = router;
