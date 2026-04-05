-- Agent 1 Extension: Schedule Management & Priority
-- Run with: node migrate_agent1_ext.js

-- 1. Add Priority to Orders
DO $$ BEGIN
    CREATE TYPE order_priority AS ENUM ('low', 'medium', 'high', 'urgent');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS priority order_priority DEFAULT 'medium';

-- 2. Add Buffer to Partner Profiles
ALTER TABLE partner_profiles ADD COLUMN IF NOT EXISTS default_buffer_min INT DEFAULT 30;

-- 3. Partner Availability Table (for recurring/blocked slots)
CREATE TABLE IF NOT EXISTS partner_availability (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    partner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_of_week INT, -- 0-6 (Sunday-Saturday) for recurring, NULL for specific date
    specific_date DATE, -- NULL for recurring
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    is_available BOOLEAN DEFAULT true, -- true = recurring available slots, false = blocked slots
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partner_avail_partner ON partner_availability(partner_id);
