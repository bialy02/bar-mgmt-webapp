-- V2: Relaxation fixes

-- 1. Usuń constraint uq_menu_item_cat_name który blokuje dodawanie bez kategorii
ALTER TABLE menu_item DROP CONSTRAINT IF EXISTS uq_menu_item_cat_name;

-- 2. Dodaj unikalność tylko po nazwie (lub nie dodawaj żadnej)
CREATE UNIQUE INDEX IF NOT EXISTS uq_menu_item_name ON menu_item(name) WHERE is_active = TRUE;

-- 3. Wstaw domyślną kategorię "Ogólne" (używana gdy brak kategorii)
INSERT INTO menu_category (id, name, sort_order, is_active)
VALUES ('00000000-0000-0000-0000-000000000001', 'Ogólne', 0, TRUE)
ON CONFLICT (name) DO NOTHING;

