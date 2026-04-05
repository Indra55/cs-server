-- Customer Profiles Migration
-- Run with: node src/database/runners/migrate_customer_profiles.js

CREATE TABLE IF NOT EXISTS customer_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(20),
    city VARCHAR(100),
    preferred_language VARCHAR(10) DEFAULT 'en',
    is_onboarded BOOLEAN DEFAULT false,
    ai_onboarding_summary TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_profiles_user ON customer_profiles(user_id);

-- Auto-update trigger
DO $$ BEGIN
    CREATE TRIGGER update_customer_profiles_updated_at BEFORE UPDATE ON customer_profiles
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
