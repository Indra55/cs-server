-- Agent 2: Vendor Role & Order Fulfillment — Database Migration

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Add 'vendor' to user_role enum
-- Postgres doesn't support 'IF NOT EXISTS' for enum values, so we use a DO block
DO $$ 
BEGIN
    ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'vendor';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Add phone and address to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS address TEXT;

-- 3. Create Vendor Profiles table
CREATE TABLE IF NOT EXISTS vendor_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    business_name VARCHAR(255),
    location VARCHAR(200),
    whatsapp_number VARCHAR(20), -- For direct communication
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Add Fulfillment Status to Orders
DO $$ BEGIN
    CREATE TYPE fulfillment_status AS ENUM ('not_required', 'pending_vendor_assignment', 'items_requested', 'out_for_delivery', 'delivered');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS fulfillment_status fulfillment_status DEFAULT 'not_required';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS vendor_id UUID REFERENCES users(id) ON DELETE SET NULL;

-- 5. Auto-update trigger for vendor_profiles
DO $$ BEGIN
    CREATE TRIGGER update_vendor_profiles_updated_at BEFORE UPDATE ON vendor_profiles
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
