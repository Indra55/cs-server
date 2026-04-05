const express = require('express');
const router = express.Router();
const multer = require('multer');
const { authenticate } = require('../middleware/auth.middleware');
const communityController = require('../controllers/community.controller');

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const fs = require('fs');
    if (!fs.existsSync('uploads')) {
      fs.mkdirSync('uploads');
    }
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Not an image! Please upload an image.'), false);
  }
});

// Routes
router.post('/admin', authenticate, communityController.createCommunity);
router.get('/', authenticate, communityController.getCommunities);
router.post('/:id/join', authenticate, communityController.joinCommunity);
router.get('/:id/posts', authenticate, communityController.getCommunityPosts);
router.post('/:id/posts', authenticate, upload.single('image'), communityController.createPost);

module.exports = router;
