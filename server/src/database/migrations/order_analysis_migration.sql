-- Migration: Create order_analysis table for Sarvam API results
CREATE TABLE IF NOT EXISTS order_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id VARCHAR(100) UNIQUE NOT NULL,
  puja_type VARCHAR(100),
  full_transcript TEXT,
  timestamped_segments JSONB,
  checkpoints JSONB,
  analysis JSONB,
  admin_verdict VARCHAR(20) DEFAULT NULL,
  admin_notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Note: In a real system, you might want a foreign key on order_id.
-- Assuming `orders(order_id)` exists:
-- ALTER TABLE order_analysis ADD CONSTRAINT fk_order FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE;
