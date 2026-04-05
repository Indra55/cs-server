-- Agent 2: Step-by-Step Puja Guidance — Database Migration

CREATE TABLE IF NOT EXISTS puja_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    puja_id UUID NOT NULL REFERENCES puja_registry(id) ON DELETE CASCADE,
    step_number INT NOT NULL,
    instruction TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(puja_id, step_number)
);

CREATE INDEX IF NOT EXISTS idx_puja_steps_puja ON puja_steps(puja_id);
