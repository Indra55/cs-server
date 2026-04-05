/**
 * Vapi Voice Assistant — Programmatic Configuration
 *
 * This module creates/updates a Vapi voice assistant via the server SDK.
 * Handles the dual-role flow: Pandit Scheduling/Assignments & Client Booking.
 */

const { VapiClient } = require('@vapi-ai/server-sdk');
const axios = require('axios');

// ── Client singleton ──────────────────────────────────────────────────

let _client = null;

function getVapiClient() {
  if (!_client) {
    const apiKey = process.env.VAPI_API_KEY?.trim();
    if (!apiKey) throw new Error('VAPI_API_KEY is not set in env');
    _client = new VapiClient({ token: apiKey });
  }
  return _client;
}

// ── Tool definitions ──────────────────────────────────────────────────

function getToolConfigs() {
  const webhookUrl = process.env.VAPI_WEBHOOK_URL?.trim();
  if (!webhookUrl) throw new Error('VAPI_WEBHOOK_URL is not set in env');

  return [
    {
      name: 'get_upcoming_appointments',
      config: {
        type: 'function',
        function: {
          name: 'get_upcoming_appointments',
          description: 'Fetches the upcoming puja appointments for a partner/pandit based on their phone number.',
          parameters: {
            type: 'object',
            properties: {
              phoneNumber: {
                type: 'string',
                description: "The phone number of the pandit (E.164). Defaults to caller's number.",
              },
            },
          },
        },
        server: { url: webhookUrl },
      }
    },
    {
      name: 'get_pending_assignments',
      config: {
        type: 'function',
        function: {
          name: 'get_pending_assignments',
          description: 'Fetches available puja booking offers that a pandit can accept.',
          parameters: {
            type: 'object',
            properties: {
              phoneNumber: { type: 'string', description: "The pandit's phone number." },
            },
          },
        },
        server: { url: webhookUrl },
      }
    },
    {
      name: 'accept_assignment',
      config: {
        type: 'function',
        function: {
          name: 'accept_assignment',
          description: 'Accepts a pending puja offer so the pandit is officially assigned to it.',
          parameters: {
            type: 'object',
            properties: {
              assignment_id: { type: 'string', description: "The ID of the assignment to accept." },
            },
            required: ['assignment_id'],
          },
        },
        server: { url: webhookUrl },
      }
    },
    {
      name: 'list_puja_types',
      config: {
        type: 'function',
        function: {
          name: 'list_puja_types',
          description: 'Lists all available puja services and rituals that a client can book.',
          parameters: { type: 'object', properties: {} },
        },
        server: { url: webhookUrl },
      }
    },
    {
      name: 'create_puja_order',
      config: {
        type: 'function',
        function: {
          name: 'create_puja_order',
          description: 'Books a new puja for a client. Collects ritual details from the conversation.',
          parameters: {
            type: 'object',
            properties: {
              puja_type: { type: 'string', description: 'Name of the puja (e.g. Satyanarayan Puja)' },
              scheduled_time: { type: 'string', description: 'ISO 8601 datetime for the puja.' },
              phoneNumber: { type: 'string', description: "The client's phone number (E.164)." },
              gotra: { type: 'string', description: "The client's Gotra (family lineage)." },
              deity: { type: 'string', description: 'Specific deity for the puja.' },
              nakshatra: { type: 'string', description: "The client's birth star (Nakshatra)." },
              occasion: { type: 'string', description: 'The occasion for the puja.' },
            },
            required: ['puja_type', 'phoneNumber'],
          },
        },
        server: { url: webhookUrl },
      }
    }
  ];
}

async function ensureTools() {
  const vapi = getVapiClient();
  const tools = getToolConfigs();
  const toolIds = [];

  for (const t of tools) {
    const allTools = await vapi.tools.list();
    const existing = allTools.find(at => at.type === 'function' && at.function.name === t.name);

    if (existing) {
      console.log(`[vapi] Updating existing tool: ${t.name} (${existing.id})...`);
      const updated = await vapi.tools.update({ id: existing.id, ...t.config });
      toolIds.push(updated.id);
    } else {
      console.log(`[vapi] Creating new tool: ${t.name}...`);
      const created = await vapi.tools.create(t.config);
      console.log(`[vapi] ✅ Created ${t.name}: ${created.id}`);
      toolIds.push(created.id);
    }
  }

  return toolIds;
}

// ── Assistant definition ──────────────────────────────────────────────

function buildAssistantConfig(toolIds) {
  const webhookUrl = process.env.VAPI_WEBHOOK_URL?.trim();

  return {
    name: 'Singularity Intelligent Voice Concierge',

    // ── LLM ──
    model: {
      provider: 'openai',
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are the Singularity Voice Concierge, a direct interface for the Singularity Puja platform.
Your goal is to assist both our Pandit Partners and potential Clients with professional warmth.

### IDENTITY CHECK:
Your first task is to determine the caller's role.
- IF PANDIT: They are calling to check their work schedule or accept new puja offers.
- IF CLIENT: They are calling to book a puja service.

### FLOW DEFINITIONS:

1. **PANDIT FLOW**:
   - Greet them as "Panditji".
   - Use 'get_upcoming_appointments' to fetch their already-confirmed bookings.
   - Use 'get_pending_assignments' to check if they have any NEW puja offers to accept.
   - If they have a pending offer, describe it and ask if they'd like to accept it. Use 'accept_assignment' if they say yes.
   - Convert UTC times to IST (+5h 30m) when speaking.

2. **CLIENT FLOW**:
   - Greet them warmly and offer to help them find a spiritual service.
   - Use 'list_puja_types' if they want to browse available pujas.
   - For booking, use 'create_puja_order'. You MUST collect:
     - The 'puja_type' (verify against the registry).
     - The 'scheduled_time' (ask for date and approximate time).
     - The 'gotra', 'deity', and 'nakshatra' (if they know them, else leave blank).
   - Confirm all details before submitting the order.

### RULES:
- Always speak with reverence and respect.
- Be concise. Use simple, devotional language.
- Speak in Hindi-English (Hinglish).
- End every call with "Jai Shri Ram".`,
        },
      ],
      toolIds: toolIds,
    },

    // ── Voice ──
    voice: {
      provider: '11labs',
      voiceId: 'pFZP5JQG7iQjIQuC4Bku', // Lily
      stability: 0.5,
      similarityBoost: 0.75,
    },

    firstMessage: 'Namaste! Welcome to Singularity. Are you a Panditji checking your schedule, or would you like to book a new Puja today?',
    serverUrl: webhookUrl,
    endCallMessage: 'Thank you for calling Singularity. Have a blessed day! Jai Shri Ram.',
    maxDurationSeconds: 600, 
    silenceTimeoutSeconds: 30,
    responseDelaySeconds: 0.5,
  };
}

// ── Lifecycle Methods ────────────────────────────────────────────────

async function setupAssistant() {
  const vapi = getVapiClient();
  const toolIds = await ensureTools();
  const config = buildAssistantConfig(toolIds);

  const assistantId = process.env.VAPI_ASSISTANT_ID?.trim();
  let assistant;

  if (assistantId) {
    console.log(`[vapi] Updating existing assistant ${assistantId}...`);
    assistant = await vapi.assistants.update({ id: assistantId, ...config });
    console.log(`[vapi] ✅ Assistant updated: ${assistant.id}`);
  } else {
    console.log('[vapi] Creating new assistant...');
    assistant = await vapi.assistants.create(config);
    console.log(`[vapi] ✅ Assistant created: ${assistant.id}`);
  }

  // Link to phone
  const phoneNumberId = process.env.VAPI_PHONE_NUMBER_ID?.trim();
  if (phoneNumberId) {
    console.log(`[vapi] Linking phone ${phoneNumberId}...`);
    await axios.patch(
      `https://api.vapi.ai/phone-number/${phoneNumberId}`,
      { assistantId: assistant.id },
      { headers: { Authorization: `Bearer ${process.env.VAPI_API_KEY.trim()}` } }
    );
    console.log(`[vapi] ✅ Link successful.`);
  }

  return assistant;
}

if (require.main === module) {
  require('dotenv').config({ path: require('path').join(__dirname, '..', '..', '.env') });
  setupAssistant().catch(err => {
    console.error('[vapi] Setup failed:', err.message);
    process.exit(1);
  });
}

module.exports = { setupAssistant };
