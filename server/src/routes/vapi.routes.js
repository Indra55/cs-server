const express = require('express');
const router = express.Router();
const pool = require('../db/pool');
const { createOrder } = require('../controllers/order.controller');

// ── Vapi Webhook Handler ─────────────────────────────────────────────

router.post('/webhook', async (req, res) => {
  const { message } = req.body;

  if (message.type === 'tool-call') {
    const { toolCalls } = message;
    const results = [];

    for (const toolCall of toolCalls) {
      const { name, args, id } = toolCall.function;
      console.log(`[vapi] Tool call: ${name}`, args);

      try {
        let result;
        if (name === 'get_upcoming_appointments') {
          result = await handleGetAppointments(args);
        } else if (name === 'get_pending_assignments') {
          result = await handleGetPendingAssignments(args);
        } else if (name === 'accept_assignment') {
          result = await handleAcceptAssignment(args);
        } else if (name === 'list_puja_types') {
          result = await handleListPujaTypes();
        } else if (name === 'create_puja_order') {
          result = await handleCreateOrder(args);
        } else {
          result = { error: `Tool ${name} not implemented` };
        }

        results.push({
          toolCallId: id,
          result: JSON.stringify(result),
        });
      } catch (err) {
        console.error(`[vapi] Error in tool ${name}:`, err.message);
        results.push({
          toolCallId: id,
          result: JSON.stringify({ error: err.message }),
        });
      }
    }

    return res.json({ results });
  }

  // Handle other message types (assistant-request, etc.) if needed
  return res.json({ success: true });
});

// ── Tool Handlers ─────────────────────────────────────────────────────

/**
 * PANDIT FLOW: Fetches upcoming appointments for a phone number.
 */
async function handleGetAppointments(args) {
    const phone = args.phoneNumber;
    console.log(`[vapi] Fetching appointments for ${phone}`);

    const result = await pool.query(
        `SELECT o.order_id, o.puja_type, o.scheduled_time_utc, o.status, u.full_name as customer_name
         FROM orders o
         JOIN users u ON u.id = o.customer_id
         JOIN users p ON p.id = o.partner_id
         WHERE p.phone = $1 AND o.status IN ('scheduled', 'confirmed', 'in_progress')
         ORDER BY o.scheduled_time_utc ASC
         LIMIT 5`,
        [phone]
    );

    if (result.rows.length === 0) {
        return { message: "No upcoming appointments found for this number." };
    }

    return { 
        count: result.rows.length,
        appointments: result.rows.map(r => ({
            id: r.order_id,
            puja: r.puja_type,
            time: r.scheduled_time_utc,
            customer: r.customer_name,
            status: r.status
        }))
    };
}

/**
 * PANDIT FLOW: Fetches pending assignment offers.
 */
async function handleGetPendingAssignments(args) {
    const phone = args.phoneNumber;
    const result = await pool.query(
        `SELECT a.id as assignment_id, o.puja_type, o.scheduled_time_utc, o.order_id
         FROM assignments a
         JOIN orders o ON o.order_id = a.order_id
         JOIN users p ON p.id = a.partner_id
         WHERE p.phone = $1 AND a.status = 'pending'
         ORDER BY a.created_at DESC`,
        [phone]
    );

    if (result.rows.length === 0) {
        return { message: "No pending assignment offers found." };
    }

    return { assignments: result.rows };
}

/**
 * PANDIT FLOW: Accepts a pending assignment.
 */
async function handleAcceptAssignment(args) {
    const { assignment_id } = args;
    
    // We update the assignment and the order status
    // To be robust, we'll do this in a transaction or use the existing service if easy
    // Here we'll just do a quick SQL for the voice demo
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const updateAssign = await client.query(
            "UPDATE assignments SET status = 'accepted' WHERE id = $1 RETURNING order_id, partner_id",
            [assignment_id]
        );
        
        if (updateAssign.rows.length === 0) throw new Error("Assignment not found");
        
        const { order_id, partner_id } = updateAssign.rows[0];
        await client.query(
            "UPDATE orders SET status = 'confirmed', partner_id = $1 WHERE order_id = $2",
            [partner_id, order_id]
        );
        
        await client.query('COMMIT');
        return { success: true, message: "Assignment accepted successfully." };
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    } finally {
        client.release();
    }
}

/**
 * CLIENT FLOW: Lists available puja types.
 */
async function handleListPujaTypes() {
    const result = await pool.query(
        'SELECT name, category, deity, description FROM puja_registry WHERE is_active = true ORDER BY name'
    );
    return { puja_types: result.rows };
}

/**
 * CLIENT FLOW: Creates a new puja order.
 */
async function handleCreateOrder(args) {
    const { 
        puja_type, scheduled_time, phoneNumber, 
        gotra, nakshatra, deity, occasion 
    } = args;

    // 1. Find or create user by phone
    let userRes = await pool.query('SELECT id FROM users WHERE phone = $1', [phoneNumber]);
    let userId;

    if (userRes.rows.length === 0) {
        // Create a guest customer
        const newUser = await pool.query(
            "INSERT INTO users (phone, role, full_name) VALUES ($1, 'customer', 'Voice Customer') RETURNING id",
            [phoneNumber]
        );
        userId = newUser.rows[0].id;
    } else {
        userId = userRes.rows[0].id;
    }

    // 2. Mock a request object for the existing createOrder controller
    const mockReq = {
        user: { id: userId, role: 'customer' },
        body: {
            puja_type,
            scheduled_time: scheduled_time || new Date(Date.now() + 86400000).toISOString(), // fallback to tomorrow
            gotra,
            nakshatra,
            deity,
            occasion,
            priority: 'medium'
        }
    };

    // We can't easily call createOrder because of res.json() etc.
    // Instead, let's just do the DB insertion directly here or extract logic.
    // To keep it simple and robust, I'll do a direct insertion.

    const pujaCheck = await pool.query(
      'SELECT id, default_duration_min FROM puja_registry WHERE name = $1 AND is_active = true',
      [puja_type]
    );
    
    if (pujaCheck.rows.length === 0) {
        throw new Error(`Invalid puja type: ${puja_type}`);
    }

    const duration = pujaCheck.rows[0].default_duration_min;

    const result = await pool.query(
      `INSERT INTO orders 
       (customer_id, puja_type, scheduled_time_utc, expected_duration_min, gotra, nakshatra, deity, occasion, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'scheduled')
       RETURNING order_id`,
      [userId, puja_type, mockReq.body.scheduled_time, duration, gotra, nakshatra, deity, occasion]
    );

    return { 
        success: true, 
        message: "Order created successfully", 
        orderId: result.rows[0].order_id 
    };
}

module.exports = router;
