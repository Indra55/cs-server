const pool = require('../db/pool');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const fs = require('fs');
const crypto = require('crypto');

const s3Client = new S3Client({
  region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Admin: Create community
exports.createCommunity = async (req, res) => {
  try {
    const { name, description, cover_image } = req.body;
    const userId = req.user.id;
    if (req.user.role !== 'admin') return res.status(403).json({ success: false, message: 'Admin only' });

    const result = await pool.query(
      `INSERT INTO communities (name, description, cover_image, created_by)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, description, cover_image, userId]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ success: false, message: 'Community name already exists' });
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// List all communities
exports.getCommunities = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Also attach whether the user has joined this community
    const result = await pool.query(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM community_members cm WHERE cm.community_id = c.id) as member_count,
        EXISTS(SELECT 1 FROM community_members cm2 WHERE cm2.community_id = c.id AND cm2.user_id = $1) as is_member
      FROM communities c
      ORDER BY created_at DESC
    `, [userId]);

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Join a community
exports.joinCommunity = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const role = req.user.role === 'partner' ? 'pandit' : 'member';

    await pool.query(
      `INSERT INTO community_members (community_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [id, userId, role]
    );

    res.json({ success: true, message: 'Joined community successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// Fetch posts
exports.getCommunityPosts = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return res.status(400).json({ success: false, message: 'Invalid community ID format' });
    }

    // We fetch the posts along with the author's name
    const result = await pool.query(`
      SELECT cp.*, u.full_name as author_name, cm.role as author_role
      FROM community_posts cp
      LEFT JOIN users u ON u.id = cp.author_id
      LEFT JOIN community_members cm ON cm.community_id = cp.community_id AND cm.user_id = cp.author_id
      WHERE cp.community_id = $1
      ORDER BY cp.created_at ASC
    `, [id]);

    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('[ERROR] getCommunityPosts:', err);
    // Be explicit about the error for debugging
    res.status(500).json({ success: false, message: 'Database error fetching posts', details: err.message });
  }
};

// Post a message or upload image
exports.createPost = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { content, post_type } = req.body; // text or broadcast

    // Check if user is a member
    const memberCheck = await pool.query(
      `SELECT role FROM community_members WHERE community_id = $1 AND user_id = $2`,
      [id, userId]
    );
    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ success: false, message: 'You must join the community to post' });
    }

    const role = memberCheck.rows[0].role;
    let actualType = req.file ? 'image' : (post_type || 'text');
    let mediaUrl = null;

    if (actualType === 'broadcast' && role !== 'pandit' && role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only Pandits can create broadcasts' });
    }

    // Handle Image Upload
    if (req.file) {
      const fileExt = req.file.originalname.split('.').pop();
      const s3Key = `community-images/${crypto.randomUUID()}.${fileExt}`;
      const fileBuffer = fs.readFileSync(req.file.path);
      
      const bucketName = process.env.AWS_S3_BUCKET;
      await s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: s3Key,
        Body: fileBuffer,
        ContentType: req.file.mimetype,
      }));

      // Cleanup local file
      fs.unlinkSync(req.file.path);

      mediaUrl = `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${s3Key}`;
    } else if (actualType === 'broadcast') {
      // If broadcast, we expect mediaUrl to hold the link (req.body.link)
      mediaUrl = req.body.link || null;
    }

    const insertRes = await pool.query(
      `INSERT INTO community_posts (community_id, author_id, content, post_type, media_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [id, userId, content, actualType, mediaUrl]
    );

    res.status(201).json({ success: true, data: insertRes.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
