const { sendText, sendButtons, sendList } = require('../whatsapp.utils');
const { translateText } = require('../../services/translate.service');
const { LANGUAGE_MAP } = require('./LANGUAGE_SELECT.state');
const pool = require('../../db/pool');

/**
 * ORDER_STATUS — View and manage orders from WhatsApp
 * Mirrors the website's "My Orders" tab.
 */

const handle = async (input, session) => {
  const trimmed = input.trim().toLowerCase();

  // Back to menu
  if (trimmed === 'back' || trimmed === 'menu' || trimmed === 'main_menu') {
    return { nextState: 'MAIN_MENU', sessionUpdates: { orderViewMode: null } };
  }

  // Book new puja
  if (trimmed === 'book_new' || trimmed.includes('book')) {
    return { nextState: 'BROWSE_PUJAS', sessionUpdates: { orderViewMode: null } };
  }

  // If viewing order list, user selected an order
  if (!session.data.orderViewMode || session.data.orderViewMode === 'list') {
    // Try to find the order by ID or index
    try {
      const userId = await getUserId(session.phone);
      if (!userId) {
        throw new Error('Account not found');
      }

      const ordersRes = await pool.query(
        `SELECT o.order_id, o.puja_type, o.status, o.scheduled_time_utc, 
                u.full_name as partner_name
         FROM orders o
         LEFT JOIN users u ON u.id = o.partner_id
         WHERE o.customer_id = $1
         ORDER BY o.created_at DESC
         LIMIT 10`,
        [userId]
      );

      const orders = ordersRes.rows;

      // Try matching by order number (1, 2, 3) or order_id
      let selectedOrder = null;
      const orderNum = parseInt(trimmed);
      if (!isNaN(orderNum) && orderNum >= 1 && orderNum <= orders.length) {
        selectedOrder = orders[orderNum - 1];
      } else {
        selectedOrder = orders.find(o =>
          o.order_id.toString() === trimmed ||
          o.order_id.toString().includes(trimmed.replace('#', '')) ||
          o.puja_type.toLowerCase().includes(trimmed)
        );
      }

      if (selectedOrder) {
        return {
          nextState: 'ORDER_STATUS',
          sessionUpdates: {
            orderViewMode: 'detail',
            viewingOrderId: selectedOrder.order_id,
          }
        };
      }
    } catch (err) {
      console.error('[ORDER_STATUS] Error finding order:', err.message);
    }
  }

  // If viewing order detail
  if (session.data.orderViewMode === 'detail') {
    if (trimmed === 'cancel_order' || trimmed === 'cancel') {
      // Cancel the order
      try {
        const orderId = session.data.viewingOrderId;
        const orderRes = await pool.query('SELECT status FROM orders WHERE order_id = $1', [orderId]);
        const status = orderRes.rows[0]?.status;

        if (['scheduled', 'confirmed'].includes(status)) {
          await pool.query('UPDATE orders SET status = $1 WHERE order_id = $2', ['cancelled', orderId]);
          return {
            nextState: 'ORDER_STATUS',
            sessionUpdates: {
              orderViewMode: 'list',
              viewingOrderId: null,
              orderCancelledMsg: `Order #${orderId} has been cancelled.`,
            }
          };
        } else {
          return {
            nextState: 'ORDER_STATUS',
            sessionUpdates: {
              orderViewMode: 'detail',
              orderErrorMsg: `Cannot cancel — order is already "${status}".`,
            }
          };
        }
      } catch (err) {
        console.error('[ORDER_STATUS] Cancel error:', err.message);
      }
    }

    if (trimmed === 'rebook' || trimmed.includes('rebook') || trimmed.includes('book again')) {
      const orderId = session.data.viewingOrderId;
      try {
        const orderRes = await pool.query('SELECT puja_type FROM orders WHERE order_id = $1', [orderId]);
        const pujaType = orderRes.rows[0]?.puja_type;

        if (pujaType) {
          const pujaRes = await pool.query(
            'SELECT id, name, category, default_duration_min, deity, description FROM puja_registry WHERE name = $1 AND is_active = true',
            [pujaType]
          );
          if (pujaRes.rows.length > 0) {
            const puja = pujaRes.rows[0];
            return {
              nextState: 'BOOK_PUJA',
              sessionUpdates: {
                orderViewMode: null,
                viewingOrderId: null,
                bookingPuja: puja,
                bookingPujaName: puja.name,
                bookingPujaId: puja.id,
                bookingPujaDuration: puja.default_duration_min,
                bookingPujaDeity: puja.deity,
                bookingMessages: null,
              }
            };
          }
        }
      } catch (err) {
        console.error('[ORDER_STATUS] Rebook error:', err.message);
      }
    }

    if (trimmed === 'back_to_list' || trimmed === 'list') {
      return { nextState: 'ORDER_STATUS', sessionUpdates: { orderViewMode: 'list', viewingOrderId: null } };
    }
  }

  // Re-prompt
  return { nextState: 'ORDER_STATUS', sessionUpdates: { invalidOrderAttempt: true } };
};

const getUserId = async (phone) => {
  // Check customer_profiles first
  let res = await pool.query(
    'SELECT user_id FROM customer_profiles WHERE phone = $1 LIMIT 1', [phone]
  );
  if (res.rows.length > 0) return res.rows[0].user_id;

  // Then partner_profiles
  res = await pool.query(
    'SELECT user_id FROM partner_profiles WHERE phone = $1 LIMIT 1', [phone]
  );
  if (res.rows.length > 0) return res.rows[0].user_id;

  return null;
};

const prompt = async (phone, session) => {
  const lang = session.data?.selectedLanguage || 'en-IN';

  // Handle cancelled message
  if (session.data?.orderCancelledMsg) {
    await sendText(phone, `❌ ${session.data.orderCancelledMsg}`);
    session.data.orderCancelledMsg = null;
  }

  if (session.data?.orderErrorMsg) {
    await sendText(phone, `⚠️ ${session.data.orderErrorMsg}`);
    session.data.orderErrorMsg = null;
  }

  // DETAIL VIEW
  if (session.data?.orderViewMode === 'detail' && session.data?.viewingOrderId) {
    const orderId = session.data.viewingOrderId;

    try {
      const orderRes = await pool.query(
        `SELECT o.*, u1.full_name as partner_name, u2.full_name as customer_name
         FROM orders o
         LEFT JOIN users u1 ON u1.id = o.partner_id
         LEFT JOIN users u2 ON u2.id = o.customer_id
         WHERE o.order_id = $1`,
        [orderId]
      );

      if (orderRes.rows.length === 0) {
        await sendText(phone, '⚠️ Order not found. Type "back" to go to the list.');
        return;
      }

      const order = orderRes.rows[0];
      const statusEmoji = {
        scheduled: '📅',
        confirmed: '✅',
        in_progress: '🔥',
        completed: '🎉',
        cancelled: '❌',
      };

      let detail = `*📋 Order Details*\n\n` +
        `🆔 *Order ID:* ${order.order_id}\n` +
        `📿 *Puja:* ${order.puja_type}\n` +
        `${statusEmoji[order.status] || '📌'} *Status:* ${order.status.replace('_', ' ').toUpperCase()}\n` +
        `📅 *Scheduled:* ${new Date(order.scheduled_time_utc).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}\n`;

      if (order.partner_name) {
        detail += `👳 *Pandit:* ${order.partner_name}\n`;
      }
      if (order.customer_name) {
        detail += `👤 *Customer:* ${order.customer_name}\n`;
      }
      if (order.gotra) detail += `🏷️ *Gotra:* ${order.gotra}\n`;
      if (order.nakshatra) detail += `⭐ *Nakshatra:* ${order.nakshatra}\n`;
      if (order.occasion) detail += `🎊 *Occasion:* ${order.occasion}\n`;
      if (order.special_instructions) detail += `📝 *Instructions:* ${order.special_instructions}\n`;

      await sendText(phone, detail);

      // Action buttons based on status
      const buttons = [];
      if (['scheduled', 'confirmed'].includes(order.status)) {
        buttons.push({ id: 'cancel_order', title: '❌ Cancel Order' });
      }
      if (order.status === 'completed') {
        buttons.push({ id: 'rebook', title: '🔄 Book Again' });
      }
      buttons.push({ id: 'back_to_list', title: '◀️ Back to List' });

      await sendButtons(phone, 'What would you like to do?', buttons.slice(0, 3));
    } catch (err) {
      console.error('[ORDER_STATUS] Detail fetch error:', err.message);
      await sendText(phone, '⚠️ Error loading order details. Type "back" to return.');
    }
    return;
  }

  // LIST VIEW (default)
  try {
    const userId = await getUserId(phone);
    if (!userId) {
      await sendText(phone, '⚠️ No account found for this number. Please complete onboarding first.\n\nType "restart" to start over.');
      return;
    }

    const role = session.data?.selectedRole || 'customer';
    const query = role === 'partner' 
      ? `SELECT o.order_id, o.puja_type, o.status, o.scheduled_time_utc, 
                u.full_name as customer_name
         FROM orders o
         LEFT JOIN users u ON u.id = o.customer_id
         WHERE o.partner_id = $1
         ORDER BY o.created_at DESC
         LIMIT 10`
      : `SELECT o.order_id, o.puja_type, o.status, o.scheduled_time_utc, 
                u.full_name as partner_name
         FROM orders o
         LEFT JOIN users u ON u.id = o.partner_id
         WHERE o.customer_id = $1
         ORDER BY o.created_at DESC
         LIMIT 10`;

    const ordersRes = await pool.query(query, [userId]);
    const orders = ordersRes.rows;

    if (orders.length === 0) {
      let msg = role === 'partner'
        ? '📋 *My Assignments*\n\nYou have no puja assignments at the moment.'
        : '📋 *My Orders*\n\nYou haven\'t booked any pujas yet!';
      
      await sendText(phone, msg);
      if (role === 'customer') {
        await sendButtons(phone, 'Get started:', [
          { id: 'book_new', title: '📿 Book a Puja' },
          { id: 'main_menu', title: '🏠 Main Menu' },
        ]);
      } else {
        await sendButtons(phone, 'Menu:', [
          { id: 'main_menu', title: '🏠 Main Menu' },
          { id: 'menu_chat', title: '💬 AI Assistant' },
        ]);
      }
      return;
    }

    const statusEmoji = {
      scheduled: '📅', confirmed: '✅', in_progress: '🔥',
      completed: '🎉', cancelled: '❌',
    };

    let msg = role === 'partner' ? `📋 *My Assignments (${orders.length})*\n\n` : `📋 *Your Orders (${orders.length})*\n\n`;
    orders.forEach((o, i) => {
      msg += `*${i + 1}.* ${statusEmoji[o.status] || '📌'} ${o.puja_type}\n`;
      msg += `   ${o.status.replace('_', ' ').toUpperCase()} • ${new Date(o.scheduled_time_utc).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}\n`;
      if (role === 'partner' && o.customer_name) msg += `   Customer: ${o.customer_name}\n`;
      if (role === 'customer' && o.partner_name) msg += `   Pandit: ${o.partner_name}\n`;
      msg += '\n';
    });

    msg += `Reply with the order number (1-${orders.length}) to view details.\nType "back" for main menu.`;

    await sendText(phone, msg);

  } catch (err) {
    console.error('[ORDER_STATUS] List fetch error:', err.message);
    await sendText(phone, '⚠️ Error loading orders. Type "back" to return to menu.');
  }
};

module.exports = { handle, prompt };
