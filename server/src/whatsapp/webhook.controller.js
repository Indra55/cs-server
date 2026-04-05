const { processMessage } = require('./state.machine');

const verifyWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
  }
  return res.sendStatus(400);
};

const handleIncomingMessage = (req, res) => {
  // IMMEDIATELY return 200 before any processing
  res.sendStatus(200);

  // If session middleware failed or didn't find botData, skip
  if (!req.botData) return;

  const { phone, input, session } = req.botData;

  // Process message asynchronously
  // Note: we're passing the pre-fetched session here so state machine doesn't have to fetch it again,
  // or state machine can update it. Let's pass it to processMessage.
  setTimeout(() => {
    processMessage(phone, input, session).catch(err => {
      console.error('Error processing WhatsApp message asynchronously:', err);
    });
  }, 0);
};

module.exports = {
  verifyWebhook,
  handleIncomingMessage
};
