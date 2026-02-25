-- V8: Usuń generated column reserved_range i EXCLUDE constraint (blokują ALTER COLUMN),
--     oraz napraw STATUS kolumny na TEXT jeśli jeszcze nie są.

-- 1) Usuń EXCLUDE constraint i generated column reservation.reserved_range
ALTER TABLE reservation DROP CONSTRAINT IF EXISTS reservation_no_overlap;
ALTER TABLE reservation DROP COLUMN IF EXISTS reserved_range;

-- 2) reservation.status -> TEXT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'reservation'
          AND column_name = 'status'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE reservation ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;
END$$;

-- 3) bar_order.status -> TEXT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'bar_order'
          AND column_name = 'status'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE bar_order ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;
END$$;

-- 4) payment.method -> TEXT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payment'
          AND column_name = 'method'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE payment ALTER COLUMN method TYPE TEXT USING method::TEXT;
    END IF;
END$$;

-- 5) payment.status -> TEXT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payment'
          AND column_name = 'status'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE payment ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;
END$$;

-- 6) app_user.role -> TEXT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'app_user'
          AND column_name = 'role'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE app_user ALTER COLUMN role TYPE TEXT USING role::TEXT;
    END IF;
END$$;

-- 7) Upewnij się że timestampy mają DEFAULT now()
ALTER TABLE bar_order
    ALTER COLUMN opened_at SET DEFAULT now(),
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now();

ALTER TABLE reservation
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now();

ALTER TABLE payment
    ALTER COLUMN created_at SET DEFAULT now();

ALTER TABLE bar_table
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now();

ALTER TABLE menu_item
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now(),
    ALTER COLUMN vat_rate SET DEFAULT 0.00;

