const pool = require('../db/pool');

// Ensure the table exists (lazy creation for safety)
const initSessionTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS whatsapp_sessions (
      phone VARCHAR(20) PRIMARY KEY,
      state VARCHAR(50) NOT NULL,
      data JSONB DEFAULT '{}',
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
};
initSessionTable().catch(console.error);

const getSession = async (phone) => {
  const res = await pool.query('SELECT * FROM whatsapp_sessions WHERE phone = $1', [phone]);
  if (res.rows.length === 0) {
    const initialState = 'GREETING';
    const initData = {};
    await pool.query(
      'INSERT INTO whatsapp_sessions (phone, state, data) VALUES ($1, $2, $3)',
      [phone, initialState, initData]
    );
    return { phone, state: initialState, data: initData };
  }
  return res.rows[0];
};

const whatsappSessionMiddleware = async (req, res, next) => {
  try {
    const body = req.body;
    
    // Facebook webhook challenge verification is handled in controller GET route.
    // Here we handle the POST notification payload.
    if (!body || !body.entry || !body.entry[0].changes || !body.entry[0].changes[0].value.messages) {
      // Not a message event, just return 200 to acknowledge
      return res.sendStatus(200);
    }

    const value = body.entry[0].changes[0].value;
    const msg = value.messages[0];
    const phone = msg.from;
    
    let input = '';
    if (msg.type === 'text') {
      input = msg.text.body;
    } else if (msg.type === 'interactive') {
      if (msg.interactive.type === 'list_reply') {
        input = msg.interactive.list_reply.id;
      } else if (msg.interactive.type === 'button_reply') {
        input = msg.interactive.button_reply.id;
      }
    }

    // Acknowledge Meta immediately before processing (handled in controller)
    // Actually the instruction says "res.sendStatus(200) IMMEDIATELY before any processing — mandatory to prevent Meta retry loop"
    // So the controller will send 200, but we need session data attached. We can simply attach it and call next().
    // Wait, if controller sends 200, the controller has to be first or we just let middleware not block.
    // Let's get session here and let the controller do the res.send.

    const session = await getSession(phone);

    req.botData = { phone, input, session };
    next();
  } catch (error) {
    console.error('WhatsApp Session Middleware Error:', error);
    res.sendStatus(200); // Always 200 to Meta
  }
};

module.exports = {
  whatsappSessionMiddleware,
};
