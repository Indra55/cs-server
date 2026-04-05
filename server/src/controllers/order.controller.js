const { validationResult } = require('express-validator');
const pool = require('../db/pool');
const { assignOrder } = require('../services/assignment.service');
const { getAnalysisByOrderId, updateAdminVerdict: dbUpdateAdminVerdict } = require('../services/order_analysis.service');
const { upsertPanditChecklist, getChecklistByOrderId: getPanditChecklistDb } = require('../services/pandit_checklist.service');
const { getDefaultChecklist } = require('../data/puja-scripts');
const { sendText: sendWhatsApp } = require('../whatsapp/whatsapp.utils');
const { translateText } = require('../services/translate.service');
const { S3Client } = require('@aws-sdk/client-s3');
const { generatePresignedUrl } = require('../utils/s3.utils');

// Shared S3 client
const s3 = new S3Client({
  region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

// Valid state transitions per SRS AG1-FR-009/010
const VALID_TRANSITIONS = {
  scheduled: ['confirmed', 'cancelled'],
  confirmed: ['in_progress', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

/**
 * POST /orders — Create a new puja order
 */
const createOrder = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, message: 'Validation error', data: errors.array() });
    }

    const customerId = req.user.id;
    const {
      puja_type, scheduled_time, timezone, language,
      gotra, sankalp_text, nakshatra, deity, occasion,
      birth_date, birth_place, special_instructions, idempotency_key,
      priority
    } = req.body;

    // Idempotency check (AG1-FR-012)
    if (idempotency_key) {
      const existingOrder = await pool.query(
        'SELECT order_id, status, created_at FROM orders WHERE idempotency_key = $1',
        [idempotency_key]
      );
      if (existingOrder.rows.length > 0) {
        return res.status(200).json({
          success: true,
          message: 'Order already exists (idempotent)',
          data: existingOrder.rows[0],
        });
      }
    }

    // Validate puja_type against registry
    const pujaCheck = await pool.query(
      'SELECT id, default_duration_min FROM puja_registry WHERE name = $1 AND is_active = true',
      [puja_type]
    );
    if (pujaCheck.rows.length === 0) {
      return res.status(422).json({
        success: false,
        message: `Invalid puja type: '${puja_type}'. Check /puja-types for available options.`,
        data: null,
      });
    }
    const expectedDuration = pujaCheck.rows[0].default_duration_min;

    // Validate scheduled_time is in the future
    const scheduledDate = new Date(scheduled_time);
    if (scheduledDate <= new Date()) {
      return res.status(422).json({
        success: false,
        message: 'scheduled_time must be in the future',
        data: null,
      });
    }

    // Insert order
    const result = await pool.query(
      `INSERT INTO orders 
       (customer_id, puja_type, scheduled_time_utc, timezone_offset, language,
        gotra, sankalp_text, nakshatra, deity, occasion,
        birth_date, birth_place, special_instructions, idempotency_key, expected_duration_min,
        priority)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING order_id, status, created_at, priority`,
      [
        customerId, puja_type, scheduledDate, timezone || 'Asia/Kolkata',
        language || 'hi', gotra, sankalp_text, nakshatra, deity, occasion,
        birth_date, birth_place, special_instructions, idempotency_key, expectedDuration,
        priority || 'medium'
      ]
    );

    const order = result.rows[0];

    // Trigger assignment engine (direct call — replaces Kafka event)
    const assignments = await assignOrder(order.order_id);

    // [FEATURE 6] Auto-translate special_instructions (fire-and-forget)
    if (special_instructions && special_instructions.trim()) {
      (async () => {
        try {
          const translated = await translateText(special_instructions, 'hi-IN', 'en-IN');
          await pool.query(
            'UPDATE orders SET special_instructions_translated = $1, translation_language = $2 WHERE order_id = $3',
            [translated, 'hi-IN', order.order_id]
          );
          console.log(`[auto-translate] Translated instructions for order ${order.order_id}`);
        } catch (err) {
          console.warn('[auto-translate] Translation failed:', err.message);
        }
      })();
    }

    // [FEATURE 3] WhatsApp order confirmation (fire-and-forget)
    (async () => {
      try {
        const customerRes = await pool.query('SELECT phone FROM users WHERE id = $1', [customerId]);
        const phone = customerRes.rows[0]?.phone;
        if (phone) {
          await sendWhatsApp(phone, `🙏 Namaste! Your ${puja_type} puja has been booked successfully.\n\n📅 Scheduled: ${scheduledDate.toLocaleString('en-IN')}\n🆔 Order ID: ${order.order_id}\n\nA certified pandit will be assigned shortly. Track your order on the DivineAI portal.`);
          console.log(`[whatsapp] Order confirmation sent to ${phone}`);
        }
      } catch (err) {
        console.warn('[whatsapp] Notification failed:', err.message);
      }
    })();

    return res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        ...order,
        assigned_partner: assignments.length > 0 ? 'pending_acceptance' : null,
        assignment_count: assignments.length,
      },
    });
  } catch (error) {
    console.error('CreateOrder Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /orders/:id — Get order detail
 */
const getOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    let query = `
      SELECT o.*, 
             u_customer.full_name as customer_name,
             u_partner.full_name as partner_name
      FROM orders o
      LEFT JOIN users u_customer ON u_customer.id = o.customer_id
      LEFT JOIN users u_partner ON u_partner.id = o.partner_id
      WHERE o.order_id = $1`;
    const params = [id];

    // Scope by role
    if (userRole === 'customer') {
      query += ' AND o.customer_id = $2';
      params.push(userId);
    } else if (userRole === 'partner') {
      query += ' AND o.partner_id = $2';
      params.push(userId);
    }
    // admin sees all

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found', data: null });
    }

    // Also fetch assignments for this order
    const assignments = await pool.query(
      `SELECT a.*, u.full_name as partner_name 
       FROM assignments a 
       JOIN users u ON u.id = a.partner_id 
       WHERE a.order_id = $1 
       ORDER BY a.score DESC`,
      [id]
    );

    const order = result.rows[0];
    const S3_BUCKET = process.env.AWS_S3_BUCKET || 'bucketlist1212';
    
    if (order.video_s3_key) {
      order.video_url = await generatePresignedUrl(s3, S3_BUCKET, order.video_s3_key);
    }
    if (order.audio_s3_key) {
      order.audio_url = await generatePresignedUrl(s3, S3_BUCKET, order.audio_s3_key);
    }

    return res.status(200).json({
      success: true,
      message: 'Order retrieved',
      data: { ...order, assignments: assignments.rows },
    });
  } catch (error) {
    console.error('GetOrder Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /orders/:id/public — Get public ritual detail
 */
const getPublicOrder = async (req, res) => {
  try {
    const { id } = req.params;

    const query = `
      SELECT o.order_id, o.puja_type, o.scheduled_time_utc, o.status, o.video_s3_key,
             u_customer.full_name as customer_name,
             u_partner.full_name as partner_name
      FROM orders o
      LEFT JOIN users u_customer ON u_customer.id = o.customer_id
      LEFT JOIN users u_partner ON u_partner.id = o.partner_id
      WHERE o.order_id = $1 AND o.status = 'completed'`;
    
    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Ritual not found or not yet verified.' });
    }

    const order = result.rows[0];
    const S3_BUCKET = process.env.AWS_S3_BUCKET || 'bucketlist1212';
    
    if (order.video_s3_key) {
      order.video_url = await generatePresignedUrl(s3, S3_BUCKET, order.video_s3_key);
    }

    return res.status(200).json({
      success: true,
      message: 'Ritual details retrieved',
      data: order,
    });
  } catch (error) {
    console.error('GetPublicOrder Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /orders — List orders (filterable, paginated)
 */
const listOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const userRole = req.user.role;
    const { partner_id, status, date, cursor, limit = 20 } = req.query;

    let query = `
      SELECT o.*, 
             u_customer.full_name as customer_name,
             u_partner.full_name as partner_name
      FROM orders o
      LEFT JOIN users u_customer ON u_customer.id = o.customer_id
      LEFT JOIN users u_partner ON u_partner.id = o.partner_id
      WHERE 1=1`;
    const params = [];
    let paramIdx = 1;

    // Scope by role
    if (userRole === 'customer') {
      query += ` AND o.customer_id = $${paramIdx++}`;
      params.push(userId);
    } else if (userRole === 'partner') {
      query += ` AND o.partner_id = $${paramIdx++}`;
      params.push(userId);
    } else if (userRole === 'admin' && partner_id) {
      query += ` AND o.partner_id = $${paramIdx++}`;
      params.push(partner_id);
    }

    // Filters
    if (status) {
      query += ` AND o.status = $${paramIdx++}`;
      params.push(status);
    }
    if (date) {
      query += ` AND DATE(o.scheduled_time_utc) = $${paramIdx++}`;
      params.push(date);
    }

    // Cursor-based pagination
    if (cursor) {
      query += ` AND o.created_at < $${paramIdx++}`;
      params.push(new Date(cursor));
    }

    query += ` ORDER BY o.created_at DESC LIMIT $${paramIdx++}`;
    params.push(parseInt(limit) + 1); // Fetch one extra to detect next page

    const result = await pool.query(query, params);

    const hasMore = result.rows.length > parseInt(limit);
    const orders = hasMore ? result.rows.slice(0, -1) : result.rows;
    const nextCursor = hasMore ? orders[orders.length - 1].created_at.toISOString() : null;

    const S3_BUCKET = process.env.AWS_S3_BUCKET || 'bucketlist1212';
    const enhancedOrders = await Promise.all(orders.map(async o => {
      if (o.video_s3_key) {
        o.video_url = await generatePresignedUrl(s3, S3_BUCKET, o.video_s3_key);
      }
      if (o.audio_s3_key) {
        o.audio_url = await generatePresignedUrl(s3, S3_BUCKET, o.audio_s3_key);
      }
      return o;
    }));

    return res.status(200).json({
      success: true,
      message: 'Orders retrieved',
      data: { orders: enhancedOrders, next_cursor: nextCursor, has_more: hasMore },
    });
  } catch (error) {
    console.error('ListOrders Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /orders/:id/status — Transition order status
 */
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status: newStatus } = req.body;

    if (!newStatus) {
      return res.status(400).json({ success: false, message: 'status is required', data: null });
    }

    // Fetch current status
    const orderResult = await pool.query(
      'SELECT order_id, status, partner_id, customer_id, puja_type FROM orders WHERE order_id = $1',
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found', data: null });
    }

    const order = orderResult.rows[0];
    const currentStatus = order.status;

    // Validate state machine transition (AG1-FR-010)
    const validNextStates = VALID_TRANSITIONS[currentStatus] || [];
    if (!validNextStates.includes(newStatus)) {
      return res.status(409).json({
        success: false,
        message: `Invalid transition: '${currentStatus}' → '${newStatus}'. Allowed: [${validNextStates.join(', ')}]`,
        data: null,
      });
    }

    // Authorization: only partner/admin can change status
    const userId = req.user.id;
    const userRole = req.user.role;
    if (userRole === 'partner' && order.partner_id !== userId) {
      return res.status(403).json({ success: false, message: 'Not your order', data: null });
    }
    if (userRole === 'customer' && newStatus !== 'cancelled') {
      return res.status(403).json({ success: false, message: 'Customers can only cancel orders', data: null });
    }

    // Update status
    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE order_id = $2 RETURNING *',
      [newStatus, id]
    );

    // Update partner active order count if status is terminal
    if (['completed', 'cancelled'].includes(newStatus) && order.partner_id) {
      await pool.query(
        'UPDATE partner_profiles SET active_order_count = GREATEST(0, active_order_count - 1) WHERE user_id = $1',
        [order.partner_id]
      );
    }

    // [FEATURE 3] WhatsApp status update (fire-and-forget)
    (async () => {
      try {
        const customerRes = await pool.query('SELECT phone FROM users WHERE id = $1', [order.customer_id]);
        const phone = customerRes.rows[0]?.phone;
        if (phone) {
          const statusMessages = {
            confirmed: `✅ Your ${order.puja_type} puja has been confirmed! A pandit has been assigned.`,
            in_progress: `🔥 Your ${order.puja_type} ritual is now in progress. The pandit has begun the ceremony.`,
            completed: `🎉 Your ${order.puja_type} puja has been completed! Visit the DivineAI portal to view your AI-verified certificate.`,
            cancelled: `❌ Your ${order.puja_type} order has been cancelled. Contact support for any questions.`,
          };
          const msg = statusMessages[newStatus];
          if (msg) {
            await sendWhatsApp(phone, msg + `\n\n🆔 Order: ${id}`);
            console.log(`[whatsapp] Status update (${newStatus}) sent to ${phone}`);
          }
        }
      } catch (err) {
        console.warn('[whatsapp] Status notification failed:', err.message);
      }
    })();

    return res.status(200).json({
      success: true,
      message: `Order status updated to '${newStatus}'`,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('UpdateOrderStatus Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /puja-types — List available puja types from registry
 */
const listPujaTypes = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, name, category, default_duration_min, deity, description FROM puja_registry WHERE is_active = true ORDER BY name'
    );
    return res.status(200).json({
      success: true,
      message: 'Puja types retrieved',
      data: result.rows,
    });
  } catch (error) {
    console.error('ListPujaTypes Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('ffmpeg-static');
const path = require('path');
const fs = require('fs');
const { PutObjectCommand } = require('@aws-sdk/client-s3');
ffmpeg.setFfmpegPath(ffmpegPath);

// Reusable S3 client for uploads
//ffmpeg.setFfmpegPath(ffmpegPath);
// Remove static S3_BUCKET constant to ensure dynamic access in dev
// const S3_BUCKET = process.env.AWS_S3_BUCKET;

const uploadRecording = async (req, res) => {
  const S3_BUCKET = process.env.AWS_S3_BUCKET || 'bucketlist1212';
  const tmpFiles = []; // Track files for cleanup
  try {
    const { id } = req.params;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }
    tmpFiles.push(file.path);

    // Verify order exists and user is assigned partner or admin
    const orderRes = await pool.query('SELECT order_id, partner_id, puja_type FROM orders WHERE order_id = $1', [id]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const order = orderRes.rows[0];
    if (req.user.role !== 'admin' && order.partner_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You are not authorized to upload for this order.' });
    }

    // Lookup registry ID if not in order (fuzzy match)
    const registryRes = await pool.query(
      'SELECT id FROM puja_registry WHERE name ILIKE $1 OR description ILIKE $1 LIMIT 1',
      [`%${order.puja_type.split(' ')[0]}%`]
    );
    const registryId = registryRes.rows[0]?.id || '00000000-0000-0000-0000-000000000000';

    // 1. Upload video to S3
    const videoExt = path.extname(file.originalname) || '.mp4';
    const videoS3Key = `rituals/${id}/video${videoExt}`;
    const videoBuffer = fs.readFileSync(file.path);

    console.log(`[upload] Uploading video to s3://${S3_BUCKET}/${videoS3Key}`);
    await s3.send(new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: videoS3Key,
      Body: videoBuffer,
      ContentType: file.mimetype || 'video/mp4',
    }));
    console.log(`[upload] Video uploaded to S3 (${videoBuffer.length} bytes)`);

    // 2. Extract audio with ffmpeg
    const audioPath = file.path.replace(path.extname(file.originalname), '') + '.mp3';
    tmpFiles.push(audioPath);

    await new Promise((resolve, reject) => {
      ffmpeg(file.path)
        .noVideo()
        .audioCodec('libmp3lame')
        .audioBitrate(192)
        .format('mp3')
        .on('error', (err) => {
          console.error('[audio] extract failed:', err);
          reject(err);
        })
        .on('end', () => resolve())
        .save(audioPath);
    });
    console.log(`[upload] Audio extracted to ${audioPath}`);

    // 3. Upload audio to S3
    const audioS3Key = `rituals/${id}/audio.mp3`;
    const audioBuffer = fs.readFileSync(audioPath);

    console.log(`[upload] Uploading audio to s3://${S3_BUCKET}/${audioS3Key}`);
    await s3.send(new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: audioS3Key,
      Body: audioBuffer,
      ContentType: 'audio/mpeg',
    }));
    console.log(`[upload] Audio uploaded to S3 (${audioBuffer.length} bytes)`);

    // 4. Synchronous call to py_server to get embedding and check duplicates
    const pyServerUrl = process.env.PY_SERVER_URL || 'http://localhost:8000';
    try {
      console.log(`[upload] Triggering py_server embedding at ${pyServerUrl}/video/embed...`);
      const embedRes = await fetch(`${pyServerUrl}/video/embed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          s3_key: videoS3Key,
          partner_profile_id: order.partner_id,
          // Fallback to puja_type if registry id is missing
          puja_registry_id: registryId,
        }),
      });

      if (!embedRes.ok) {
        throw new Error(`py_server returned ${embedRes.status}`);
      }

      const embedData = await embedRes.json();
      console.log(`[upload] py_server embed response:`, embedData);

      if (embedData.is_duplicate) {
        // Stop execution, do NOT update order status
        return res.status(409).json({
          success: false,
          isDuplicate: true,
          message: 'DUPLICATE RECORDING DETECTED. This video matches an existing ritual in our database.',
          data: {
            matched_video_id: embedData.matched_video_id,
            similarity: embedData.similarity_score
          }
        });
      }
    } catch (err) {
      console.warn(`[upload] py_server embed failed:`, err.message);
      // We could fail the upload here, or fallback to accepting it. Let's accept it but log strongly
      console.log("[upload] Proceeding with order completion despite embedding failure.");
    }

    // 5. Update order with S3 keys (not local paths!) since it is NOT a duplicate
    const updatedOrder = await pool.query(
      'UPDATE orders SET video_s3_key = $1, audio_s3_key = $2, recording_status = $3, status = $4 WHERE order_id = $5 RETURNING *',
      [videoS3Key, audioS3Key, 'uploaded', 'completed', id]
    );

    const responsePayload = {
      success: true,
      message: 'Recording uploaded to S3 and audio extracted. Order marked as completed.',
      data: {
        ...updatedOrder.rows[0],
        video_url: await generatePresignedUrl(s3, S3_BUCKET, videoS3Key),
        audio_url: await generatePresignedUrl(s3, S3_BUCKET, audioS3Key),
      }
    };

    // Respond to client immediately so they don't timeout waiting for LLM
    res.status(200).json(responsePayload);

    // 6. Asynchronously run the Sarvam AI verifier in background
    (async () => {
      try {
        console.log(`[ai-worker] Firing background transcript for Order ${id}...`);
        const { transcribeAudio } = require('../services/sarvam.service');
        const { analyzeTranscript } = require('../services/analysis.service');
        const { upsertAnalysis } = require('../services/order_analysis.service');
        const { getChecklistByOrderId } = require('../services/pandit_checklist.service');
        const { getDefaultChecklist } = require('../data/puja-scripts');

        // Note: we're using the audioPath which was kept specifically for this before cleanup
        const sttResult = await transcribeAudio(audioPath);
        console.log(`[ai-worker] Transcribed ${sttResult.transcript.length} chars...`);

        const checklistRecord = await getChecklistByOrderId(id);
        const checklist = checklistRecord?.confirmed
          ? checklistRecord.checklist
          : await getDefaultChecklist(order.puja_type);

        const analysis = await analyzeTranscript(
          sttResult.transcript,
          order.puja_type,
          sttResult.diarized_transcript.entries,
          checklist
        );
        console.log(`[ai-worker] Evaluation complete! Populating order_analysis table...`);

        await upsertAnalysis({
          orderId: id,
          pujaType: order.puja_type,
          fullTranscript: sttResult.transcript,
          timestampedSegments: {
            timestamps: sttResult.timestamps,
            diarized_transcript: sttResult.diarized_transcript,
          },
          checkpoints: analysis.sections || [],
          analysis,
          checklist,
        });
      } catch (err) {
        console.error('[ai-worker] Background analysis failed out:', err);
      } finally {
        // Cleanup all temp files AFTER background AI is done executing!
        for (const f of tmpFiles) {
          try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch (_) { }
        }
      }
    })();

    // Required so we don't double-call res.json() or miss cleanup if failure happens earlier
    return;
  } catch (error) {
    console.error('UploadRecording Error:', error);
    // If it hit an error before background execution spawned, clean up now natively
    for (const f of tmpFiles) {
      try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch (_) { }
    }
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * POST /orders/:orderId/admin-verdict
 *
 * Body: { verdict: "approved"|"rejected"|"flagged", notes?: string }
 */
const adminVerdict = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { verdict, notes } = req.body;

    const VALID_VERDICTS = ['approved', 'rejected', 'flagged'];
    if (!verdict || !VALID_VERDICTS.includes(verdict)) {
      return res.status(400).json({
        success: false,
        message: `Invalid verdict. Must be one of: ${VALID_VERDICTS.join(', ')}`,
        data: null,
      });
    }

    // Check the record exists
    const existing = await getAnalysisByOrderId(orderId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'No analysis found for this order', data: null });
    }

    const updated = await dbUpdateAdminVerdict(orderId, verdict, notes);

    return res.status(200).json({
      success: true,
      orderId,
      adminVerdict: updated.admin_verdict,
      notes: updated.admin_notes,
      updatedAt: updated.updated_at,
    });
  } catch (error) {
    console.error('AdminVerdict Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /orders/:orderId/checkpoints
 *
 * Returns the full checkpoint/section breakdown for the admin dashboard.
 */
const getCheckpoints = async (req, res) => {
  try {
    const { orderId } = req.params;

    const record = await getAnalysisByOrderId(orderId);
    if (!record) {
      return res.status(404).json({ success: false, message: 'No analysis found for this order', data: null });
    }

    const analysis = record.analysis || {};

    return res.status(200).json({
      success: true,
      orderId,
      pujaType: record.puja_type,
      checkpoints: record.checkpoints || [],
      overallVerdict: analysis.verdict || null,
      adminVerdict: record.admin_verdict || null,
      adminNotes: record.admin_notes || null,
      completenessScore: analysis.completenessScore ?? null,
      authenticityScore: analysis.authenticityScore ?? null,
      insights: analysis.insights || null,
    });
  } catch (error) {
    console.error('GetCheckpoints Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * POST /orders/:orderId/checklist
 *
 * Appends the custom pandit checklist to the order.
 */
const submitPanditChecklist = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { pujaType, sections } = req.body;

    if (!sections || !Array.isArray(sections) || sections.length === 0) {
      return res.status(400).json({ success: false, message: 'sections must be a non-empty array', data: null });
    }

    if (sections.length > 30) {
      return res.status(400).json({ success: false, message: 'Max 30 sections allowed', data: null });
    }

    const orderSet = new Set();
    let criticalCount = 0;

    for (const sec of sections) {
      if (!sec.id || !sec.name || !Array.isArray(sec.requiredPhrases) || sec.requiredPhrases.length === 0 || typeof sec.order !== 'number' || typeof sec.critical !== 'boolean') {
        return res.status(400).json({ success: false, message: 'Invalid section format. Each section must have id, name, requiredPhrases (non-empty array), order (number), critical (boolean)', data: null });
      }
      if (orderSet.has(sec.order)) {
        return res.status(400).json({ success: false, message: 'order values must be unique within the array', data: null });
      }
      orderSet.add(sec.order);
      if (sec.critical) criticalCount++;
    }

    const updated = await upsertPanditChecklist(orderId, pujaType, sections);

    return res.status(200).json({
      success: true,
      orderId,
      pujaType,
      totalSections: sections.length,
      criticalSections: criticalCount,
      confirmedAt: updated.confirmed_at
    });
  } catch (error) {
    console.error('SubmitPanditChecklist Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * GET /orders/:orderId/checklist
 */
const getPanditChecklist = async (req, res) => {
  try {
    const { orderId } = req.params;

    // Check DB first
    const record = await getPanditChecklistDb(orderId);
    if (record && record.confirmed) {
      return res.status(200).json({
        success: true,
        orderId,
        confirmed: true,
        confirmedAt: record.confirmed_at,
        pujaType: record.puja_type,
        sections: record.checklist
      });
    }

    // fallback to default
    const orderRes = await pool.query('SELECT puja_type FROM orders WHERE order_id = $1', [orderId]);
    if (orderRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found', data: null });
    }
    const oPujaType = orderRes.rows[0].puja_type;
    const defaultChecklist = await getDefaultChecklist(oPujaType);

    return res.status(200).json({
      success: true,
      orderId,
      confirmed: false,
      confirmedAt: null,
      pujaType: oPujaType,
      sections: defaultChecklist || []
    });

  } catch (error) {
    console.error('GetPanditChecklist Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

module.exports = {
  createOrder,
  getOrder,
  listOrders,
  updateOrderStatus,
  listPujaTypes,
  uploadRecording,
  adminVerdict,
  getCheckpoints,
  submitPanditChecklist,
  getPanditChecklist,
  getPublicOrder
};
