-- Agent 2: Guidance Agent (Checklist) — Database Migration
-- Run with: node src/database/runners/migrate_agent2.js

-- ========================
-- ENUMS
-- ========================
DO $$ BEGIN
    CREATE TYPE checklist_item_status AS ENUM ('needed', 'already_has', 'not_applicable');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE checklist_status AS ENUM ('pending_approval', 'approved', 'modification_requested');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ========================
-- PUJA ITEMS (Templates)
-- ========================
CREATE TABLE IF NOT EXISTS puja_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    puja_id UUID NOT NULL REFERENCES puja_registry(id) ON DELETE CASCADE,
    item_name VARCHAR(200) NOT NULL,
    description TEXT,
    quantity VARCHAR(50),
    is_mandatory BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_puja_items_puja ON puja_items(puja_id);

-- ========================
-- ORDER CHECKLISTS
-- ========================
CREATE TABLE IF NOT EXISTS order_checklists (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
    approver_id UUID REFERENCES users(id), -- The Pandit who approved it
    status checklist_status DEFAULT 'pending_approval',
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(order_id)
);

-- ========================
-- CHECKLIST ITEMS (Instances)
-- ========================
CREATE TABLE IF NOT EXISTS checklist_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    checklist_id UUID NOT NULL REFERENCES order_checklists(id) ON DELETE CASCADE,
    item_name VARCHAR(200) NOT NULL,
    quantity VARCHAR(50),
    status checklist_item_status DEFAULT 'needed',
    is_mandatory BOOLEAN DEFAULT true,
    marked_by UUID REFERENCES users(id), -- Who marked it (Customer/Pandit)
    marked_at TIMESTAMPTZ,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_checklist_items_checklist ON checklist_items(checklist_id);

-- ========================
-- AUTO-UPDATE TRIGGER for order_checklists
-- ========================
DO $$ BEGIN
    CREATE TRIGGER update_order_checklists_updated_at BEFORE UPDATE ON order_checklists
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
