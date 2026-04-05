const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const pool = require('../db/pool');
const { generateTokens } = require('../utils/jwt.utils');

const signup = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation error', data: errors.array() });
    }

    const { full_name, email, password, role, phone, address } = req.body;

    // Check if user exists
    const userResult = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (userResult.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'User already exists', data: null });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 12);

    // Insert user
    const newUserResult = await pool.query(
      'INSERT INTO users (full_name, email, password_hash, role, phone, address) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, full_name, email, role, created_at',
      [full_name, email, password_hash, role, phone, address]
    );

    const user = newUserResult.rows[0];

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Hash refresh token and store
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, refreshTokenHash, expiresAt]
    );

    // Send refresh token in httpOnly cookie
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: { accessToken }
    });
  } catch (error) {
    console.error('Signup Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation error', data: errors.array() });
    }

    const { email, password, role } = req.body;

    const userResult = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', data: null });
    }

    const user = userResult.rows[0];

    // Verify role match
    if (user.role !== role) {
      return res.status(401).json({ success: false, message: 'Role mismatch', data: null });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials', data: null });
    }

    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user);

    // Hash refresh token and store
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, refreshTokenHash, expiresAt]
    );

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      data: { accessToken }
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

const refresh = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      return res.status(401).json({ success: false, message: 'No refresh token provided', data: null });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    } catch (err) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token', data: null });
    }

    const { id } = decoded;

    // Find refresh tokens for this user
    const tokensResult = await pool.query('SELECT * FROM refresh_tokens WHERE user_id = $1', [id]);
    
    let tokenMatched = false;
    let tokenIdToDelete = null;

    for (const row of tokensResult.rows) {
      const isMatch = await bcrypt.compare(refreshToken, row.token_hash);
      if (isMatch) {
        tokenMatched = true;
        tokenIdToDelete = row.id;
        
        // Check expiry
        if (new Date() > row.expires_at) {
          tokenMatched = false;
        }
        break;
      }
    }

    if (!tokenMatched) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token', data: null });
    }

    // Get user details
    const userResult = await pool.query('SELECT id, role FROM users WHERE id = $1', [id]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'User not found', data: null });
    }
    const user = userResult.rows[0];

    // Optional: Refresh Token Rotation
    // await pool.query('DELETE FROM refresh_tokens WHERE id = $1', [tokenIdToDelete]);

    const payload = { id: user.id, role: user.role };
    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '24h' });

    return res.status(200).json({
      success: true,
      message: 'Access token refreshed',
      data: { accessToken }
    });
  } catch (error) {
    console.error('Refresh Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

const logout = async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    
    if (refreshToken && req.user) {
      // Find and delete the specific refresh token hash from db
      const tokensResult = await pool.query('SELECT * FROM refresh_tokens WHERE user_id = $1', [req.user.id]);
      for (const row of tokensResult.rows) {
        const isMatch = await bcrypt.compare(refreshToken, row.token_hash);
        if (isMatch) {
          await pool.query('DELETE FROM refresh_tokens WHERE id = $1', [row.id]);
          break;
        }
      }
    }
    
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
      data: null
    });
  } catch (error) {
    console.error('Logout Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

const me = async (req, res) => {
  try {
    const userId = req.user.id;
    const userResult = await pool.query(
      'SELECT id, full_name, email, role, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found', data: null });
    }

    return res.status(200).json({
      success: true,
      message: 'User info retrieved successfully',
      data: userResult.rows[0]
    });
  } catch (error) {
    console.error('Me Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

const getVendors = async (req, res) => {
  try {
    const vendorsResult = await pool.query(
      "SELECT id, full_name, phone FROM users WHERE role = 'vendor'"
    );
    return res.status(200).json({ 
      success: true, 
      data: vendorsResult.rows 
    });
  } catch (error) {
    console.error('GetVendors Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  signup,
  login,
  refresh,
  logout,
  me,
  getVendors
};
