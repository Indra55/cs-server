# DivineLedger (Singularity) 🪔
### *Every Prayer, Verified.*
DivineLedger is a state-of-the-art **AI-Powered Ritual Fulfillment Infrastructure** designed to manage, coordinate, and cryptographically verify Hindu worship ceremonies (Pujas). 

Devotees can book ceremonies (via an interactive voice concierge or web dashboard), temple authorities/independent priests (Pandits) accept bookings, and a specialized **multimodal AI pipeline** transcribes and semantically audits the ceremony recordings to ensure canonical Sanskrit compliance (correct mantras, required ingredients, verified steps, and duration guidelines) with automated fraud detection and audio de-duplication.

---

## 🚀 Key Technological Innovations

*   **🎙️ Conversational Voice Concierge (Vapi AI + GPT-4o-mini + ElevenLabs)**: A fully automated voice receptionist speaking formal "Hinglish". It identifies the caller's role, guiding Pandits to accept pending offers in real-time, and helping Devotees browse services and create booking orders.
*   **🔊 Multimodal Speech Audit & Grading (Sarvam AI)**: Automatically processes completed puja recordings using Sarvam's `saaras:v3` Speech-to-Text (optimized for Indian accents and speaker diarization). The resulting transcripts are evaluated by the `sarvam-m` model to verify target Sanskrit mantras, calculate completeness & authenticity scores (0-100), and flag low-effort or fraudulent uploads.
*   **🧠 Client-Side ReAct Loop (Featherless AI)**: The Sanctuary Chatbot on the frontend implements a dynamic client-side **Reasoning and Acting (ReAct)** cycle using `Qwen2.5-72B-Instruct`. The agent generates database calls (`[CALL: get_my_orders]`), which the client interceptor executes via Axios before feeding the results back to the LLM for a final plain-text answer.
*   **🛡️ Video & Audio De-duplication (pgvector)**: Integrates PostgreSQL's `pgvector` extension to generate `576-dimensional` media embeddings. Cosine-similarity searches index files to immediately flag and reject recycled footage or duplicate audio uploads.
*   **🛒 Saffron-Kit Recommendations**: Suggests ingredient kits sourced from standard catalogs (ranking options based on matching coverage) alongside personalized ritual preparation tips and Pandit capabilities suggestions.

---

## 🛠️ System Architecture

```mermaid
graph TD
    subgraph Frontend [Next.js Web App]
        DevoteeUI["Devotee Dashboard"]
        PanditUI["Pandit Dashboard"]
        SanctuaryAI["Sanctuary AI Advisor (ReAct client-side Qwen-72B)"]
    end

    subgraph Backend [Express API Server]
        AuthCtrl["Auth Controller (JWT + bcrypt)"]
        OrderCtrl["Order & Scheduling Engine"]
        VapiWebhook["Vapi Webhook Tool Router"]
        SarvamCtrl["Sarvam API Controller (Audio STT & Grading)"]
    end

    subgraph Cognitive [Cognitive Layer]
        VapiVoice["Vapi Interactive Voice Engine"]
        SarvamSTT["Sarvam Speech STT (saaras:v3)"]
        SarvamLLM["Sarvam Chat LLM (sarvam-m)"]
        Featherless["Featherless AI (Qwen-72B-Instruct)"]
    end

    subgraph Database [Postgres Vector Database]
        PGSQL["Relational Schemas"]
        PGVector["pgvector (Similarity Audits)"]
    end

    DevoteeUI -->|REST API| AuthCtrl
    PanditUI -->|Direct Upload| SarvamCtrl
    VapiVoice -->|Tool Call| VapiWebhook
    SanctuaryAI -->|Fetch context| AuthCtrl
    SanctuaryAI -->|Wrapper| Featherless

    SarvamCtrl -->|1. Transcribe| SarvamSTT
    SarvamCtrl -->|2. Verify & Grade| SarvamLLM
    SarvamCtrl -->|3. Save Analysis| PGSQL

    SarvamCtrl -->|4. Generate Embeddings| PGVector
```

---

## 📂 Project Structure

```text
cs2/
├── frontend/                  # Next.js Frontend
│   ├── src/
│   │   ├── app/               # Next.js App Router Pages
│   │   │   ├── admin/         # Administrative Audit Queue & Leaderboard
│   │   │   ├── assistant/     # Sanctuary Chat Advisor (ReAct implementation)
│   │   │   ├── auth/          # Authentication Screens (Signup / Login)
│   │   │   ├── customer/      # Devotee Booking, Recommendations, & Muhurats
│   │   │   └── partner/       # Pandit Acceptance Console & Upload Form
│   │   ├── components/        # Reusable UI Blocks (Sidebar, Splash, Card)
│   │   └── lib/               # Custom Interceptors & API Client
│   └── package.json           # Frontend package dependencies
│
└── server/                    # Express Backend
    ├── src/
    │   ├── app.js             # Main server middleware setup & routing
    │   ├── controllers/       # HTTP Request handlers
    │   ├── database/          # Migrations (pgvector, tables) and Seed scripts
    │   ├── routes/            # REST endpoint definitions
    │   ├── services/          # Core Business Logic (Sarvam STT, Vapi, Muhurats)
    │   └── utils/             # Helper wrappers (Featherless, fileCleanups)
    ├── index.js               # Port listener entry point
    └── package.json           # Backend package dependencies
```

---

## ⚙️ Environment Configurations

Setup files inside the directories as indicated below:

### 1. Server Configuration (`server/.env`)
Create a `.env` file inside the `server/` directory:
```env
PORT=5000
CLIENT_URL=http://localhost:3000
DATABASE_URL=postgresql://<username>:<password>@localhost:5432/divine_ledger

# JWT Auth Keys
JWT_SECRET=your_super_jwt_secret_token
JWT_REFRESH_SECRET=your_super_jwt_refresh_token

# AWS S3 Storage Keys
AWS_ACCESS_KEY_ID=your_aws_access_key
AWS_SECRET_ACCESS_KEY=your_aws_secret_key
AWS_REGION=us-east-1
S3_BUCKET_NAME=your-divine-ledger-bucket

# Vapi Voice Assistant Credentials
VAPI_API_KEY=your_vapi_api_key
VAPI_ASSISTANT_ID=your_voice_assistant_id
VAPI_PHONE_NUMBER_ID=optional_phone_number_link_id
VAPI_WEBHOOK_URL=https://your-public-ngrok-url/vapi/webhook

# Sarvam AI Credentials
SARVAM_API_KEY=your_sarvam_api_key

# Featherless AI Credentials (Qwen model endpoints)
FEATHERLESS_API_KEY=your_featherless_api_key
FEATHERLESS_MODEL=Qwen/Qwen2.5-72B-Instruct
FEATHERLESS_BASE_URL=https://api.featherless.ai/v1
```

### 2. Frontend Configuration (`frontend/.env.local`)
Create a `.env.local` file inside the `frontend/` directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

---

## ⚡ Setup & Installation

### Prerequisite
*   **Node.js**: `v18.x` or later
*   **PostgreSQL**: `v15.x` or later with the `pgvector` extension installed.

### Step 1: Database Setup
1. Log into your PostgreSQL instance and create the database:
   ```sql
   CREATE DATABASE divine_ledger;
   ```
2. Enable `pgvector` and `uuid-ossp` extensions:
   ```sql
   \c divine_ledger;
   CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
   CREATE EXTENSION IF NOT EXISTS vector;
   ```

### Step 2: Initialize Server
1. Navigate to the server folder:
   ```bash
   cd server
   ```
2. Install backend dependencies:
   ```bash
   npm install
   ```
3. Run the migrations to build standard tables and triggers:
   ```bash
   npm run setup
   ```
   *Note: This command runs migrations, setups agent schemas, and seeds default puja registry items and bundle kits.*
4. Start the Express backend in development mode:
   ```bash
   npm run dev
   ```
   *The API server will launch at `http://localhost:5000`.*

### Step 3: Initialize Frontend
1. Open a new terminal session and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Start the Next.js development client:
   ```bash
   npm run dev
   ```
   *Open `http://localhost:3000` on your browser to view the application.*

---

## 🤖 Administrative Setup & Testing

### 1. Dynamic Assistant Provisions
To provision or sync your local Vapi Assistant rules and ElevenLabs voices directly to the cloud, run:
```bash
cd server
npm run vapi:setup
```

### 2. Mock Test Verification Pipeline
If you would like to test the entire Speech-to-Text and automated `sarvam-m` ritual grading pipeline without uploading a file manually:
1. Place a test MP3 recording at `server/test-audio/satyanarayan.mp3`.
2. Ensure backend server is running.
3. Access the mock execution testing script:
   ```bash
   curl http://localhost:5000/sarvam/test-pipeline
   ```
4. Check the Admin Dashboard under **Verifications Queue** to see the fully generated transcription, completeness metrics, identified checkpoints, and verdict ratings!

---

## 📜 Devotion License
Secured through Cryptography and Devoted to standardizing sacred Indian traditions, 2026. *Jai Shri Ram.*
