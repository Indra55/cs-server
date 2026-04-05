const { validationResult } = require('express-validator');
const pool = require('../db/pool');
const { generateOnboardingSummary, suggestCapabilities } = require('../utils/featherless.utils');

/**
 * POST /partners/profile — Complete onboarding profile
 */
const completeProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Validation error', data: errors.array() });
    }

    const userId = req.user.id;

    // Check if profile already exists
    const existing = await pool.query('SELECT id FROM partner_profiles WHERE user_id = $1', [userId]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'Profile already exists. Use PATCH to update.', data: null });
    }

    const {
      phone, region, city, languages, puja_capabilities,
      experience_years, temple_affiliation, preferred_language,
      default_buffer_min
    } = req.body;

    // Get user full_name for AI summary
    const userResult = await pool.query('SELECT full_name FROM users WHERE id = $1', [userId]);
    const fullName = userResult.rows[0]?.full_name || 'Partner';

    // Generate AI onboarding summary
    const partnerData = {
      full_name: fullName,
      region, city, languages, puja_capabilities,
      experience_years, temple_affiliation,
    };
    const aiSummary = await generateOnboardingSummary(partnerData);

    const result = await pool.query(
      `INSERT INTO partner_profiles 
       (user_id, phone, region, city, languages, puja_capabilities, experience_years, 
        temple_affiliation, preferred_language, is_onboarded, ai_onboarding_summary,
        default_buffer_min)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10, $11)
       RETURNING *`,
      [
        userId, phone, region, city,
        languages || ['en'],
        puja_capabilities || [],
        experience_years || 0,
        temple_affiliation,
        preferred_language || 'en',
        aiSummary,
        default_buffer_min || 30
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Partner profile created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('CompleteProfile Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /partners/profile — Get own profile
 */
const getProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT u.full_name, u.email, u.role, pp.*
       FROM users u
       LEFT JOIN partner_profiles pp ON pp.user_id = u.id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found', data: null });
    }

    const profile = result.rows[0];

    if (!profile.is_onboarded) {
      return res.status(200).json({
        success: true,
        message: 'Profile not yet completed',
        data: { full_name: profile.full_name, email: profile.email, is_onboarded: false },
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Partner profile retrieved',
      data: profile,
    });
  } catch (error) {
    console.error('GetProfile Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /partners/profile — Update profile fields
 */
const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const allowedFields = [
      'phone', 'region', 'city', 'languages', 'puja_capabilities',
      'experience_years', 'temple_affiliation', 'preferred_language',
      'default_buffer_min'
    ];

    const updates = [];
    const values = [];
    let paramIndex = 1;

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = $${paramIndex}`);
        values.push(req.body[field]);
        paramIndex++;
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update', data: null });
    }

    values.push(userId);
    const result = await pool.query(
      `UPDATE partner_profiles SET ${updates.join(', ')} WHERE user_id = $${paramIndex} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Partner profile not found', data: null });
    }

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('UpdateProfile Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * POST /partners/availability — Add availability or block
 */
const addAvailability = async (req, res) => {
  try {
    const userId = req.user.id;
    const { day_of_week, specific_date, start_time, end_time, is_available } = req.body;

    if (!start_time || !end_time) {
      return res.status(400).json({ success: false, message: 'start_time and end_time are required', data: null });
    }

    const result = await pool.query(
      `INSERT INTO partner_availability (partner_id, day_of_week, specific_date, start_time, end_time, is_available)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, day_of_week, specific_date, start_time, end_time, is_available ?? true]
    );

    return res.status(201).json({
      success: true,
      message: 'Availability added successfully',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('AddAvailability Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /partners/availability — Get availability rules
 */
const getAvailability = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      'SELECT * FROM partner_availability WHERE partner_id = $1 ORDER BY specific_date, day_of_week, start_time',
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Availability rules retrieved',
      data: result.rows,
    });
  } catch (error) {
    console.error('GetAvailability Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * DELETE /partners/availability/:id — Remove availability rule
 */
const deleteAvailability = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM partner_availability WHERE id = $1 AND partner_id = $2 RETURNING *',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Availability rule not found', data: null });
    }

    return res.status(200).json({
      success: true,
      message: 'Availability rule removed',
      data: null,
    });
  } catch (error) {
    console.error('DeleteAvailability Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /partners/onboarding-suggest — Get AI suggestions
 */
const getOnboardingSuggestions = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT pp.*, u.full_name FROM partner_profiles pp
       JOIN users u ON u.id = pp.user_id
       WHERE pp.user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Complete your profile first', data: null });
    }

    const profile = result.rows[0];
    const suggestions = await suggestCapabilities(profile);

    if (!suggestions) {
      return res.status(503).json({
        success: false,
        message: 'AI service temporarily unavailable. Try again later.',
        data: null,
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Suggestions generated successfully',
      data: suggestions,
    });
  } catch (error) {
    console.error('OnboardingSuggestions Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

module.exports = {
  completeProfile,
  getProfile,
  updateProfile,
  getOnboardingSuggestions,
  addAvailability,
  getAvailability,
  deleteAvailability,
};
