const express = require('express');
const { authenticate } = require('../middleware/auth.middleware');
const { getPujaScripts, getPujaTypes } = require('../controllers/puja-scripts.controller');

const router = express.Router();

router.use(authenticate);

// GET /puja-scripts
router.get('/', getPujaTypes);

// GET /puja-scripts/:pujaType
router.get('/:pujaType', getPujaScripts);

module.exports = router;
