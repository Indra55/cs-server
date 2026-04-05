ALTER TABLE puja_registry ADD COLUMN IF NOT EXISTS default_checklist JSONB DEFAULT '[]'::jsonb;
