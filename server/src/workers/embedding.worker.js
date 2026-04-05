const pool = require('../db/pool');
const EventEmitter = require('events');

// Event emitter to notify routes of embedding status changes
const embeddingEvents = new EventEmitter();

let isPolling = false;
let pollTimeout = null;

const POLL_INTERVAL_MS = 5000; // Poll every 5 seconds

/**
 * The core worker loop that checks the `orders` table for recordings
 * that are currently stuck in 'uploaded'. It then queries `video_embeddings`
 * to see if py_server has updated the embedding status.
 */
const pollEmbeddings = async () => {
  if (isPolling) return;
  isPolling = true;

  try {
    // Find all orders that have uploaded a video but hasn't been verified yet.
    // (recording_status in ('uploaded', 'pending'))
    const pendingOrdersRes = await pool.query(`
      SELECT order_id, video_s3_key 
      FROM orders 
      WHERE recording_status = 'uploaded' AND video_s3_key IS NOT NULL
    `);

    const pendingOrders = pendingOrdersRes.rows;

    for (const order of pendingOrders) {
      // Look up the corresponding embedding by s3_key
      const embedRes = await pool.query(`
        SELECT id, status, error_message 
        FROM video_embeddings 
        WHERE s3_key = $1
        ORDER BY created_at DESC 
        LIMIT 1
      `, [order.video_s3_key]);

      if (embedRes.rows.length === 0) {
        // No embedding found yet (maybe py_server hasn't processed the file)
        continue;
      }

      const embedData = embedRes.rows[0];

      if (embedData.status === 'completed') {
        // Embedding done. Need to check video_duplicates table
        const duplicateRes = await pool.query(`
          SELECT is_duplicate, similarity_score, matched_video_id
          FROM video_duplicates
          WHERE video_embedding_id = $1
        `, [embedData.id]);

        let isDuplicate = false;
        let matchDetails = null;

        if (duplicateRes.rows.length > 0) {
           const dupRun = duplicateRes.rows[0];
           if (dupRun.is_duplicate) {
              isDuplicate = true;
              matchDetails = { similarity: dupRun.similarity_score, matched_video_id: dupRun.matched_video_id };
           }
        }

        // Update the order recording status based on duplicate check
        const newStatus = isDuplicate ? 'duplicate_detected' : 'verified';
        
        await pool.query(
          'UPDATE orders SET recording_status = $1 WHERE order_id = $2',
          [newStatus, order.order_id]
        );

        console.log(`[EmbeddingWorker] Order ${order.order_id} marked as ${newStatus}`);
        
        // Emit event so SSE can push to frontend
        embeddingEvents.emit('embedding_update', {
           orderId: order.order_id,
           status: newStatus,
           s3Key: order.video_s3_key,
           details: matchDetails
        });

      } else if (embedData.status === 'failed') {
        // Update order to reflect failed processing
        await pool.query(
          'UPDATE orders SET recording_status = $1 WHERE order_id = $2',
          ['failed', order.order_id]
        );

        console.log(`[EmbeddingWorker] Order ${order.order_id} embedding failed! Reason: ${embedData.error_message}`);

        // Emit event so SSE can push to frontend
        embeddingEvents.emit('embedding_update', {
           orderId: order.order_id,
           status: 'failed',
           s3Key: order.video_s3_key,
           error: embedData.error_message
        });
      }
    }
  } catch (error) {
    console.error('[EmbeddingWorker] Polling error:', error);
  } finally {
    isPolling = false;
    // Schedule next loop
    pollTimeout = setTimeout(pollEmbeddings, POLL_INTERVAL_MS);
  }
};

const startWorker = () => {
  console.log(`[EmbeddingWorker] Started polling every ${POLL_INTERVAL_MS}ms...`);
  pollEmbeddings();
};

const stopWorker = () => {
  if (pollTimeout) {
    clearTimeout(pollTimeout);
    pollTimeout = null;
  }
  console.log('[EmbeddingWorker] Stopped.');
};

module.exports = {
  startWorker,
  stopWorker,
  embeddingEvents
};
