CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Ensure user_role enum exists
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('partner', 'admin', 'customer');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- pgvector for video embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- Video embeddings (references existing partner_profiles and puja_registry)
CREATE TABLE IF NOT EXISTS video_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_profile_id UUID REFERENCES partner_profiles(id) ON DELETE CASCADE,
    puja_registry_id UUID REFERENCES puja_registry(id) ON DELETE CASCADE,
    s3_key VARCHAR(512) NOT NULL,
    embedding vector(576) NOT NULL,
    frame_count INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Duplicate detection results
CREATE TABLE IF NOT EXISTS video_duplicates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    video_embedding_id UUID REFERENCES video_embeddings(id) ON DELETE CASCADE,
    is_duplicate BOOLEAN NOT NULL DEFAULT false,
    matched_video_id UUID REFERENCES video_embeddings(id) ON DELETE SET NULL,
    similarity_score FLOAT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Index for fast cosine similarity search
CREATE INDEX IF NOT EXISTS idx_video_embeddings_cosine
ON video_embeddings USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);
