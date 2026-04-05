-- Agent 2 Recommendation & Bundling Migration
-- This schema supports kits (bundles) and puja-to-puja relationships

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. All unique items available on the platform
CREATE TABLE IF NOT EXISTS item_catalog (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    category VARCHAR(100),
    description TEXT,
    is_standard BOOLEAN DEFAULT true, -- Whether it's a common item like 'Ghee'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Pre-defined kits sourced from pujasamagrionline.in
CREATE TABLE IF NOT EXISTS bundles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) UNIQUE NOT NULL,
    price DECIMAL(10, 2),
    source_url TEXT,
    image_url TEXT,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Junction table for items within a bundle
CREATE TABLE IF NOT EXISTS bundle_items (
    bundle_id UUID REFERENCES bundles(id) ON DELETE CASCADE,
    item_id UUID REFERENCES item_catalog(id) ON DELETE CASCADE,
    quantity VARCHAR(100), -- e.g. '100g', '1 piece'
    PRIMARY KEY (bundle_id, item_id)
);

-- 4. Recommendations between different puja types
-- e.g. Ganesha Pujan is often recommended before Satyanarayan Katha
CREATE TABLE IF NOT EXISTS puja_recommendations (
    puja_id UUID REFERENCES puja_registry(id) ON DELETE CASCADE,
    recommended_puja_id UUID REFERENCES puja_registry(id) ON DELETE CASCADE,
    recommendation_reason TEXT,
    relevance_score FLOAT DEFAULT 1.0,
    PRIMARY KEY (puja_id, recommended_puja_id)
);

-- 5. Explicit mapping of which bundles fit which pujas
CREATE TABLE IF NOT EXISTS puja_bundle_mappings (
    puja_id UUID REFERENCES puja_registry(id) ON DELETE CASCADE,
    bundle_id UUID REFERENCES bundles(id) ON DELETE CASCADE,
    is_perfect_match BOOLEAN DEFAULT false, -- If the bundle contains ALL required items
    match_percentage FLOAT,
    PRIMARY KEY (puja_id, bundle_id)
);

-- 6. Track item usage across pujas (for reverse lookup)
-- This is derived but keeping it as a view or table for performance
CREATE OR REPLACE VIEW item_puja_usage AS
SELECT 
    ic.name as item_name,
    ic.id as item_id,
    pr.name as puja_name,
    pr.id as puja_id
FROM puja_items pi
JOIN puja_registry pr ON pr.id = pi.puja_id
JOIN item_catalog ic ON ic.name = pi.item_name;
