-- V4: Ensure default category exists
-- Wstawia domyślną kategorię jeśli nie istnieje (np. gdy V2 nie zadziałała)
INSERT INTO menu_category (id, name, sort_order, is_active, created_at, updated_at)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Ogólne',
    0,
    TRUE,
    now(),
    now()
)
ON CONFLICT (id) DO NOTHING;

