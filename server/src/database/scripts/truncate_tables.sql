-- Truncate all tables for Agent 1 & Core
-- Cascading to handle foreign key dependencies

TRUNCATE TABLE 
    notifications,
    assignments,
    orders,
    partner_availability,
    partner_profiles,
    checklist_items,
    order_checklists,
    users
RESTART IDENTITY CASCADE;

-- Note: puja_registry is reference data and typically not truncated for E2E tests, 
-- but if you want to clear everything, you can add it above.
