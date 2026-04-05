-- Simplify Onboarding — Add missing columns to partner_profiles
ALTER TABLE partner_profiles ADD COLUMN IF NOT EXISTS gotra VARCHAR(200);
ALTER TABLE partner_profiles ADD COLUMN IF NOT EXISTS availability TEXT;
ALTER TABLE partner_profiles ADD COLUMN IF NOT EXISTS provides_samagri BOOLEAN DEFAULT false;

-- Update indexes
CREATE INDEX IF NOT EXISTS idx_partner_profiles_phone ON partner_profiles(phone);
