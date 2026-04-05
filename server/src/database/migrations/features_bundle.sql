-- Migration: Features Bundle
-- 1. Puja Reviews (Devotee Ratings)
-- 2. Muhurat Calendar (Auspicious Time Picker)
-- 3. Translated instructions column on orders

-- ==========================================
-- 1. PUJA REVIEWS
-- ==========================================
CREATE TABLE IF NOT EXISTS puja_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(order_id),
  customer_id UUID NOT NULL REFERENCES users(id),
  partner_id UUID NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(order_id) -- one review per order
);

CREATE INDEX IF NOT EXISTS idx_reviews_partner ON puja_reviews(partner_id);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON puja_reviews(customer_id);

-- ==========================================
-- 2. MUHURAT CALENDAR
-- ==========================================
CREATE TABLE IF NOT EXISTS muhurat_calendar (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  puja_type TEXT NOT NULL,
  date DATE NOT NULL,
  time_start TIME NOT NULL,
  time_end TIME NOT NULL,
  tithi TEXT,
  nakshatra TEXT,
  significance TEXT,
  is_recommended BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_muhurat_puja ON muhurat_calendar(puja_type, date);

-- ==========================================
-- 3. TRANSLATED INSTRUCTIONS ON ORDERS
-- ==========================================
ALTER TABLE orders ADD COLUMN IF NOT EXISTS special_instructions_translated TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS translation_language TEXT;
