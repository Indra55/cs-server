const pool = require('../db/pool');

/**
 * GET /notifications — List user's notifications
 */
const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;
    const { cursor, limit = 20, unread_only } = req.query;

    let query = `SELECT * FROM notifications WHERE user_id = $1`;
    const params = [userId];
    let paramIdx = 2;

    if (unread_only === 'true') {
      query += ` AND is_read = false`;
    }

    if (cursor) {
      query += ` AND created_at < $${paramIdx++}`;
      params.push(new Date(cursor));
    }

    query += ` ORDER BY created_at DESC LIMIT $${paramIdx++}`;
    params.push(parseInt(limit) + 1);

    const result = await pool.query(query, params);

    const hasMore = result.rows.length > parseInt(limit);
    const notifications = hasMore ? result.rows.slice(0, -1) : result.rows;
    const nextCursor = hasMore ? notifications[notifications.length - 1].created_at.toISOString() : null;

    // Get unread count
    const unreadResult = await pool.query(
      'SELECT COUNT(*) as unread_count FROM notifications WHERE user_id = $1 AND is_read = false',
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Notifications retrieved',
      data: {
        notifications,
        unread_count: parseInt(unreadResult.rows[0].unread_count),
        next_cursor: nextCursor,
        has_more: hasMore,
      },
    });
  } catch (error) {
    console.error('GetNotifications Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /notifications/:id/read — Mark single notification as read
 */
const markRead = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Notification not found', data: null });
    }

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('MarkRead Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

/**
 * PATCH /notifications/read-all — Mark all notifications as read
 */
const markAllRead = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false RETURNING id',
      [userId]
    );

    return res.status(200).json({
      success: true,
      message: `${result.rowCount} notifications marked as read`,
      data: { updated_count: result.rowCount },
    });
  } catch (error) {
    console.error('MarkAllRead Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error', data: null });
  }
};

module.exports = {
  getNotifications,
  markRead,
  markAllRead,
};
