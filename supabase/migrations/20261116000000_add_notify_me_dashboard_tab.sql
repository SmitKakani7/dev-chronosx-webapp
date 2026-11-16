-- ==============================================================================
-- Migration: Add 'Notify Me' to dashboard_tabs for dynamic Admin Panel control
-- ==============================================================================

-- 1. Ensure 'Notify Me' tab exists in public.dashboard_tabs
INSERT INTO public.dashboard_tabs (name, is_visible, is_active, display_order)
VALUES ('Notify Me', true, true, 16)
ON CONFLICT (name) 
DO UPDATE SET 
    is_visible = EXCLUDED.is_visible,
    is_active = EXCLUDED.is_active;

-- Helper query to turn off 'Notify Me' button globally:
-- UPDATE public.dashboard_tabs SET is_visible = false WHERE name = 'Notify Me';

-- Helper query to turn on 'Notify Me' button globally:
-- UPDATE public.dashboard_tabs SET is_visible = true WHERE name = 'Notify Me';

