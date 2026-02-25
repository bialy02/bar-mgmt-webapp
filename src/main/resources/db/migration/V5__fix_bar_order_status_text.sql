-- V5: Napraw kolumnę bar_order.status jeśli nadal jest ENUM order_status
-- Spring Data JDBC wysyła VARCHAR - PostgreSQL custom enum wymaga rzutowania.
-- Konwertujemy na TEXT żeby Spring Data działał bez konfiguracji.

DO $$
BEGIN
    -- Napraw bar_order.status jeśli jest enumem
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'bar_order'
          AND column_name = 'status'
          AND udt_name = 'order_status'
    ) THEN
        ALTER TABLE bar_order ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;

    -- Napraw reservation.status jeśli jest enumem (backup dla V3/V6)
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'reservation'
          AND column_name = 'status'
          AND udt_name = 'reservation_status'
    ) THEN
        -- Usuń constraint overlap jeśli istnieje
        ALTER TABLE reservation DROP CONSTRAINT IF EXISTS reservation_no_overlap;
        ALTER TABLE reservation ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;

    -- Napraw payment.method / payment.status jeśli są enumami
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payment'
          AND column_name = 'method'
          AND udt_name = 'payment_method'
    ) THEN
        ALTER TABLE payment ALTER COLUMN method TYPE TEXT USING method::TEXT;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payment'
          AND column_name = 'status'
          AND udt_name = 'payment_status'
    ) THEN
        ALTER TABLE payment ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;

    -- Napraw app_user.role jeśli jest enumem
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'app_user'
          AND column_name = 'role'
          AND udt_name = 'user_role'
    ) THEN
        ALTER TABLE app_user ALTER COLUMN role TYPE TEXT USING role::TEXT;
    END IF;

    -- Napraw stock_movement.movement_type jeśli jest enumem
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'stock_movement'
          AND column_name = 'movement_type'
          AND udt_name = 'stock_movement_type'
    ) THEN
        ALTER TABLE stock_movement ALTER COLUMN movement_type TYPE TEXT USING movement_type::TEXT;
    END IF;
END$$;

-- Upewnij się że bar_table i menu_item mają timestampy z defaultem
ALTER TABLE bar_table
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now();

ALTER TABLE menu_item
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now(),
    ALTER COLUMN vat_rate SET DEFAULT 0.00;

-- Upewnij się że bar_order ma timestampy z defaultem
ALTER TABLE bar_order
    ALTER COLUMN opened_at SET DEFAULT now(),
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now();

