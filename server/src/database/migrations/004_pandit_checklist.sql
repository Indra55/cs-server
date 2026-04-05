-- Migration: Add pandit checklists table and alter order_analysis

ALTER TABLE order_analysis 
ADD COLUMN IF NOT EXISTS pandit_confirmed_checklist JSONB DEFAULT NULL,
ADD COLUMN IF NOT EXISTS checklist_confirmed_at TIMESTAMP DEFAULT NULL;

CREATE TABLE IF NOT EXISTS pandit_checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id VARCHAR(100) UNIQUE NOT NULL,
  puja_type VARCHAR(100) NOT NULL,
  checklist JSONB NOT NULL,
  confirmed BOOLEAN DEFAULT FALSE,
  confirmed_at TIMESTAMP DEFAULT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
