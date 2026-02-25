-- V7: Napraw brakujące DEFAULT dla reservation.created_at/updated_at
--     oraz upewnij się że status w reservation/bar_order jest TEXT.

-- reservation: timestampy z DEFAULT now()
ALTER TABLE reservation
    ALTER COLUMN created_at SET DEFAULT now(),
    ALTER COLUMN updated_at SET DEFAULT now();

-- Usuń constraint EXCLUDE i generated column (blokują ALTER COLUMN)
ALTER TABLE reservation DROP CONSTRAINT IF EXISTS reservation_no_overlap;
ALTER TABLE reservation DROP COLUMN IF EXISTS reserved_range;

-- Upewnij się że reservation.status jest TEXT (na wypadek gdy V6 nie zadziałał)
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

-- bar_order: upewnij się że status jest TEXT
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

-- payment: upewnij się że method/status są TEXT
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

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payment'
          AND column_name = 'status'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE payment ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;
END$$;

-- payment: created_at DEFAULT now()
ALTER TABLE payment
    ALTER COLUMN created_at SET DEFAULT now();


-- bar_order: upewnij się że status jest TEXT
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

-- payment: upewnij się że method/status są TEXT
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

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'payment'
          AND column_name = 'status'
          AND udt_name != 'text'
    ) THEN
        ALTER TABLE payment ALTER COLUMN status TYPE TEXT USING status::TEXT;
    END IF;
END$$;

-- payment: created_at DEFAULT now()
ALTER TABLE payment
    ALTER COLUMN created_at SET DEFAULT now();


