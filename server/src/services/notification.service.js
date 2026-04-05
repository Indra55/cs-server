const pool = require('../db/pool');

const TEMPLATES = {
  new_assignment: {
    title: 'New Puja Assigned',
    body: 'New puja assigned: {puja_type} on {date} at {time}. Tap to view details and accept.',
  },
  reminder_60: {
    title: '60-Minute Reminder',
    body: 'Reminder: {puja_type} starts in 60 minutes. Review your checklist now.',
  },
  reminder_30: {
    title: '30-Minute Reminder',
    body: '30 minutes to {puja_type}. Please confirm you are at the location.',
  },
  reminder_10: {
    title: '10-Minute Reminder',
    body: '10 minutes! Begin preparations for {puja_type}.',
  },
  sla_escalation: {
    title: 'SLA Alert',
    body: 'ALERT: Order {order_id} is overdue. Partner has not started. Admin review required.',
  },
  conflict: {
    title: 'Schedule Conflict',
    body: 'Schedule conflict detected: {puja_type} overlaps with another assigned puja. Please review your schedule.',
  },
  order_update: {
    title: 'Order Update',
    body: 'Order {order_id} status updated to {status}.',
  },
};

/**
 * Create and persist a notification
 */
async function createNotification(userId, orderId, type, customData = {}) {
  try {
    const template = TEMPLATES[type];
    if (!template) {
      console.error(`[Notification] Unknown type: ${type}`);
      return null;
    }

    let title = template.title;
    let body = template.body;

    // Replace placeholders
    for (const [key, value] of Object.entries(customData)) {
      title = title.replace(`{${key}}`, value);
      body = body.replace(`{${key}}`, value);
    }

    const result = await pool.query(
      `INSERT INTO notifications (user_id, order_id, type, title, body)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, orderId, type, title, body]
    );

    return result.rows[0];
  } catch (error) {
    console.error('[Notification] Failed to create:', error.message);
    return null;
  }
}

/**
 * Create notification with custom title/body (no template)
 */
async function createCustomNotification(userId, orderId, type, title, body) {
  try {
    const result = await pool.query(
      `INSERT INTO notifications (user_id, order_id, type, title, body)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, orderId, type, title, body]
    );
    return result.rows[0];
  } catch (error) {
    console.error('[Notification] Failed to create custom:', error.message);
    return null;
  }
}

module.exports = {
  createNotification,
  createCustomNotification,
  TEMPLATES,
};
