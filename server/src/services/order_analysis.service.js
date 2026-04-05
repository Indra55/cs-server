const pool = require('../db/pool');

/**
 * Ensure the order_analysis table exists.
 * Called once at startup or can be run via a migration script.
 */
async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_analysis (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id VARCHAR(100) UNIQUE NOT NULL,
      puja_type VARCHAR(100),
      full_transcript TEXT,
      timestamped_segments JSONB,
      checkpoints JSONB,
      analysis JSONB,
      pandit_confirmed_checklist JSONB,
      checklist_confirmed_at TIMESTAMP,
      admin_verdict VARCHAR(20) DEFAULT NULL,
      admin_notes TEXT DEFAULT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

/**
 * Upsert (insert or update) a full analysis record.
 *
 * @param {object} params
 * @param {string} params.orderId
 * @param {string} params.pujaType
 * @param {string} params.fullTranscript
 * @param {object} params.timestampedSegments  – { words, start_time_seconds, end_time_seconds, entries }
 * @param {Array}  params.checkpoints          – sections[] array from analysis
 * @param {object} params.analysis             – full analysis object
 * @param {Array}  params.checklist            – the checklist used (default or pandit confirmed)
 * @returns {Promise<object>} saved row
 */
async function upsertAnalysis({ orderId, pujaType, fullTranscript, timestampedSegments, checkpoints, analysis, checklist }) {
  const result = await pool.query(
    `INSERT INTO order_analysis
       (order_id, puja_type, full_transcript, timestamped_segments, checkpoints, analysis, pandit_confirmed_checklist, checklist_confirmed_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
     ON CONFLICT (order_id) DO UPDATE SET
       puja_type            = EXCLUDED.puja_type,
       full_transcript      = EXCLUDED.full_transcript,
       timestamped_segments = EXCLUDED.timestamped_segments,
       checkpoints          = EXCLUDED.checkpoints,
       analysis             = EXCLUDED.analysis,
       pandit_confirmed_checklist = EXCLUDED.pandit_confirmed_checklist,
       checklist_confirmed_at = NOW(),
       updated_at           = NOW()
     RETURNING *`,
    [
      orderId,
      pujaType,
      fullTranscript,
      JSON.stringify(timestampedSegments),
      JSON.stringify(checkpoints),
      JSON.stringify(analysis),
      checklist ? JSON.stringify(checklist) : null,
    ]
  );
  return result.rows[0];
}

/**
 * Fetch an order_analysis record by orderId.
 *
 * @param {string} orderId
 * @returns {Promise<object|null>}
 */
async function getAnalysisByOrderId(orderId) {
  const result = await pool.query(
    'SELECT * FROM order_analysis WHERE order_id = $1',
    [orderId]
  );
  return result.rows[0] || null;
}

/**
 * Update the admin verdict and notes for an order.
 *
 * @param {string} orderId
 * @param {string} verdict   – "approved" | "rejected" | "flagged"
 * @param {string} notes
 * @returns {Promise<object>} updated row
 */
async function updateAdminVerdict(orderId, verdict, notes) {
  const result = await pool.query(
    `UPDATE order_analysis
     SET admin_verdict = $1, admin_notes = $2, updated_at = NOW()
     WHERE order_id = $3
     RETURNING *`,
    [verdict, notes || null, orderId]
  );
  return result.rows[0] || null;
}

module.exports = { ensureTable, upsertAnalysis, getAnalysisByOrderId, updateAdminVerdict };
