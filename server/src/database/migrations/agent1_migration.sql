-- Agent 1: Order Management Agent — Database Migration
-- Run with: npm run migrate:agent1

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================
-- ENUMS
-- ========================
DO $$ BEGIN
    CREATE TYPE order_status AS ENUM ('scheduled','confirmed','in_progress','completed','cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE payment_status AS ENUM ('pending','paid','refunded');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE assignment_status AS ENUM ('pending_acceptance','accepted','rejected','expired','completed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE scoring_method AS ENUM ('ml_model','rule_based','manual_override');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_type AS ENUM ('new_assignment','reminder_60','reminder_30','reminder_10','sla_escalation','conflict','order_update');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE notification_channel AS ENUM ('in_app','push','sms','whatsapp');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ========================
-- PARTNER PROFILES
-- ========================
CREATE TABLE IF NOT EXISTS partner_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    phone VARCHAR(20),
    region VARCHAR(200),
    city VARCHAR(100),
    languages TEXT[] DEFAULT '{"en"}',
    puja_capabilities TEXT[] DEFAULT '{}',
    experience_years INT DEFAULT 0,
    temple_affiliation VARCHAR(300),
    preferred_language VARCHAR(10) DEFAULT 'en',
    is_onboarded BOOLEAN DEFAULT false,
    quality_score FLOAT DEFAULT 50.0,
    active_order_count INT DEFAULT 0,
    ai_onboarding_summary TEXT,
    gotra VARCHAR(200),
    availability TEXT,
    provides_samagri BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ========================
-- PUJA REGISTRY (reference data)
-- ========================
DROP TABLE IF EXISTS puja_registry CASCADE;
CREATE TABLE IF NOT EXISTS puja_registry (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    category VARCHAR(100),
    default_duration_min INT DEFAULT 60,
    deity VARCHAR(100),
    description TEXT,
    is_active BOOLEAN DEFAULT true
);

-- ========================
-- ORDERS
-- ========================
CREATE TABLE IF NOT EXISTS orders (
    order_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES users(id),
    partner_id UUID REFERENCES users(id),
    puja_type VARCHAR(100) NOT NULL,
    status order_status DEFAULT 'scheduled',
    scheduled_time_utc TIMESTAMPTZ NOT NULL,
    timezone_offset VARCHAR(50) DEFAULT 'Asia/Kolkata',
    language VARCHAR(10) DEFAULT 'hi',
    gotra VARCHAR(200),
    sankalp_text TEXT,
    nakshatra VARCHAR(100),
    deity VARCHAR(100),
    occasion VARCHAR(200),
    birth_date DATE,
    birth_place VARCHAR(200),
    special_instructions TEXT,
    payment_status payment_status DEFAULT 'pending',
    idempotency_key UUID UNIQUE,
    expected_duration_min INT DEFAULT 60,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_partner_status ON orders(partner_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_scheduled_time ON orders(scheduled_time_utc);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- ========================
-- ASSIGNMENTS
-- ========================
CREATE TABLE IF NOT EXISTS assignments (
    assignment_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    partner_id UUID NOT NULL REFERENCES users(id),
    status assignment_status DEFAULT 'pending_acceptance',
    score FLOAT,
    scoring_method scoring_method DEFAULT 'rule_based',
    offered_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    rejection_reason VARCHAR(200),
    outcome_quality_score FLOAT
);

CREATE INDEX IF NOT EXISTS idx_assignments_order ON assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_assignments_partner_status ON assignments(partner_id, status);

-- ========================
-- NOTIFICATIONS
-- ========================
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(order_id) ON DELETE SET NULL,
    type notification_type NOT NULL,
    channel notification_channel DEFAULT 'in_app',
    title VARCHAR(300) NOT NULL,
    body TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);

-- ========================
-- AUTO-UPDATE TRIGGER for updated_at
-- ========================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DO $$ BEGIN
    CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TRIGGER update_partner_profiles_updated_at BEFORE UPDATE ON partner_profiles
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
