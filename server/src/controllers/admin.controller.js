const pool = require('../db/pool');
const { S3Client } = require('@aws-sdk/client-s3');
const { generatePresignedUrl } = require('../utils/s3.utils');

const s3 = new S3Client({
  region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// 1. Dashboard Stats
const getDashboardStats = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    const totalOrdersRes = await pool.query('SELECT COUNT(*) FROM orders WHERE DATE(created_at) = $1', [today]);
    
    // Using order_analysis to get verification counts
    const pendingVerifsRes = await pool.query('SELECT COUNT(*) FROM order_analysis WHERE admin_verdict IS NULL');
    const approvedTodayRes = await pool.query('SELECT COUNT(*) FROM order_analysis WHERE admin_verdict = $1 AND DATE(updated_at) = $2', ['approved', today]);
    const flaggedTodayRes = await pool.query('SELECT COUNT(*) FROM order_analysis WHERE admin_verdict IN ($1, $2) AND DATE(updated_at) = $3', ['flagged', 'rejected', today]);
    
    const recentOrdersRes = await pool.query(`
      SELECT o.order_id, o.puja_type, o.status, o.created_at, oa.analysis->>'verdict' as ai_verdict, oa.admin_verdict 
      FROM orders o 
      LEFT JOIN order_analysis oa ON o.order_id::text = oa.order_id 
      ORDER BY o.created_at DESC LIMIT 10
    `);

    res.status(200).json({
      success: true,
      data: {
        totalOrdersToday: parseInt(totalOrdersRes.rows[0].count),
        pendingVerifications: parseInt(pendingVerifsRes.rows[0].count),
        approvedToday: parseInt(approvedTodayRes.rows[0].count),
        flaggedToday: parseInt(flaggedTodayRes.rows[0].count),
        recentOrders: recentOrdersRes.rows
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 2. Orders Page List
const listAdminOrders = async (req, res) => {
  try {
    const { status, partner_id, puja_type, ai_verdict, admin_verdict, sort_by } = req.query;
    
    let query = `
      SELECT o.*, 
             u.full_name as customer_name,
             p.full_name as partner_name,
             oa.analysis->>'verdict' as ai_verdict,
             (oa.analysis->>'completenessScore')::numeric as completeness_score,
             (oa.analysis->>'authenticityScore')::numeric as authenticity_score,
             oa.admin_verdict
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.id
      LEFT JOIN users p ON o.partner_id = p.id
      LEFT JOIN order_analysis oa ON o.order_id::text = oa.order_id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (status) { query += ` AND o.status = $${idx++}`; params.push(status); }
    if (puja_type) { query += ` AND o.puja_type = $${idx++}`; params.push(puja_type); }
    if (partner_id) { query += ` AND o.partner_id = $${idx++}`; params.push(partner_id); }
    if (ai_verdict) { query += ` AND oa.analysis->>'verdict' = $${idx++}`; params.push(ai_verdict); }
    if (admin_verdict) { query += ` AND oa.admin_verdict = $${idx++}`; params.push(admin_verdict); }

    if (sort_by === 'completeness') {
      query += ` ORDER BY completeness_score DESC NULLS LAST`;
    } else if (sort_by === 'authenticity') {
      query += ` ORDER BY authenticity_score DESC NULLS LAST`;
    } else {
      query += ` ORDER BY o.created_at DESC`;
    }

    const { rows } = await pool.query(query, params);
    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 3. Order Detail
const getOrderDetail = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { rows: orderRows } = await pool.query(`
      SELECT o.*, 
             u.full_name as customer_name,
             p.full_name as partner_name,
             pp.temple_affiliation
      FROM orders o
      LEFT JOIN users u ON o.customer_id = u.id
      LEFT JOIN users p ON o.partner_id = p.id
      LEFT JOIN partner_profiles pp ON p.id = pp.user_id
      WHERE o.order_id = $1
    `, [orderId]);

    if (orderRows.length === 0) return res.status(404).json({ success: false, message: 'Not found' });
    
    const order = orderRows[0];
    const S3_BUCKET = process.env.AWS_S3_BUCKET || 'bucketlist1212';
    
    if (order.video_s3_key) {
      order.video_url = await generatePresignedUrl(s3, S3_BUCKET, order.video_s3_key);
    }
    if (order.audio_s3_key) {
      order.audio_url = await generatePresignedUrl(s3, S3_BUCKET, order.audio_s3_key);
    }

    const { rows: analysisRows } = await pool.query('SELECT * FROM order_analysis WHERE order_id = $1', [orderId]);
    const analysis = analysisRows[0] || null;

    res.status(200).json({
      success: true,
      data: {
        order: order,
        analysis: analysis ? {
          verdict: analysis.analysis?.verdict,
          verdictReason: analysis.analysis?.verdictReason,
          completenessScore: analysis.analysis?.completenessScore,
          authenticityScore: analysis.analysis?.authenticityScore,
          insights: analysis.analysis?.insights,
          mantrasDetected: analysis.analysis?.mantrasDetected || [],
          mantrasExpected: analysis.analysis?.mantrasExpected || [],
          missingMantras: analysis.analysis?.missingMantras || [],
          fraudFlags: analysis.analysis?.fraudFlags || [],
          checkpoints: analysis.checkpoints || [],
          panditConfirmedChecklist: analysis.pandit_confirmed_checklist,
          adminVerdict: analysis.admin_verdict,
          adminNotes: analysis.admin_notes,
          timestampedSegments: analysis.timestamped_segments,
          fullTranscript: analysis.full_transcript
        } : null
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 4. Partners
const listPartners = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.created_at, 
             pp.region, pp.city, pp.temple_affiliation, pp.active_order_count, pp.is_onboarded, pp.quality_score,
             (SELECT COUNT(*) FROM orders WHERE partner_id = u.id) as total_orders
      FROM users u
      JOIN partner_profiles pp ON u.id = pp.user_id
      WHERE u.role = 'partner'
      ORDER BY u.created_at DESC
    `);
    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

const getPartnerDetail = async (req, res) => {
  try {
    const { partnerId } = req.params;
    const { rows } = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.phone, u.created_at, 
             pp.region, pp.city, pp.temple_affiliation, pp.active_order_count, pp.is_onboarded, pp.quality_score, pp.puja_capabilities
      FROM users u
      JOIN partner_profiles pp ON u.id = pp.user_id
      WHERE u.id = $1
    `, [partnerId]);

    const { rows: orders } = await pool.query('SELECT * FROM orders WHERE partner_id = $1 ORDER BY created_at DESC', [partnerId]);
    
    const S3_BUCKET = process.env.AWS_S3_BUCKET || 'bucketlist1212';
    const enhancedOrders = await Promise.all(orders.map(async o => {
      if (o.video_s3_key) {
        o.video_url = await generatePresignedUrl(s3, S3_BUCKET, o.video_s3_key);
      }
      return o;
    }));

    if(rows.length > 0) rows[0].orders = enhancedOrders;
    
    res.status(200).json({ success: true, data: rows[0] || null });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 5. Pending Verifications
const listPendingVerifications = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT o.order_id, o.puja_type, o.created_at as order_created, 
             oa.analysis->>'verdict' as ai_verdict, 
             oa.updated_at as analysis_time,
             p.full_name as partner_name
      FROM order_analysis oa
      JOIN orders o ON oa.order_id = o.order_id::text
      LEFT JOIN users p ON o.partner_id = p.id
      WHERE oa.admin_verdict IS NULL
      ORDER BY oa.updated_at ASC
    `);
    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 5b. Verification History
const listVerificationHistory = async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT o.order_id, o.puja_type, o.created_at as order_created, 
             oa.analysis->>'verdict' as ai_verdict, 
             oa.admin_verdict,
             oa.updated_at as analysis_time,
             p.full_name as partner_name
      FROM order_analysis oa
      JOIN orders o ON oa.order_id = o.order_id::text
      LEFT JOIN users p ON o.partner_id = p.id
      WHERE oa.admin_verdict IS NOT NULL
      ORDER BY oa.updated_at DESC
      LIMIT 100
    `);
    res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

// 6. Analytics
const getAnalytics = async (req, res) => {
  try {
    const { rows: completedCount } = await pool.query('SELECT COUNT(*) FROM orders WHERE status = $1', ['completed']);
    const { rows: approvalRate } = await pool.query(`
      SELECT 
        (COUNT(*) FILTER (WHERE admin_verdict = 'approved')::float / NULLIF(COUNT(admin_verdict), 0)) * 100 as rate
      FROM order_analysis 
      WHERE admin_verdict IS NOT NULL
    `);
    const { rows: avgScore } = await pool.query('SELECT AVG((analysis->>\'completenessScore\')::numeric) as avg_score FROM order_analysis');
    
    res.status(200).json({
      success: true,
      data: {
        totalCompleted: parseInt(completedCount[0]?.count || 0),
        approvalRate: parseFloat(approvalRate[0]?.rate || 0).toFixed(2),
        avgCompleteness: parseFloat(avgScore[0]?.avg_score || 0).toFixed(2),
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  getDashboardStats,
  listAdminOrders,
  getOrderDetail,
  listPartners,
  getPartnerDetail,
  listPendingVerifications,
  listVerificationHistory,
  getAnalytics
};
