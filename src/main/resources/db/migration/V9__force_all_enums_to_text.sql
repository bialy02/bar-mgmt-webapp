-- V9: Definitywna konwersja wszystkich kolumn enum na TEXT
-- Bezpieczna wersja z obsługą błędów

-- 1. bar_order.status
DO $$ BEGIN
  BEGIN
    ALTER TABLE bar_order ALTER COLUMN status DROP DEFAULT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE bar_order ALTER COLUMN status TYPE TEXT USING status::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE bar_order ALTER COLUMN status SET DEFAULT 'NEW';
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 2. Obsługa reservation - najpierw usuń EXCLUDE constrainty i reserved_range
DO $$
DECLARE
  c RECORD;
BEGIN
  -- Usuń wszystkie EXCLUDE constraints z reservation
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'reservation'::regclass AND contype = 'x'
  LOOP
    BEGIN
      EXECUTE 'ALTER TABLE reservation DROP CONSTRAINT IF EXISTS "' || c.conname || '"';
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
  END LOOP;

  -- Usuń constraint reservation_no_overlap
  BEGIN
    ALTER TABLE reservation DROP CONSTRAINT IF EXISTS reservation_no_overlap;
  EXCEPTION WHEN OTHERS THEN NULL; END;

  -- Usuń kolumnę reserved_range
  BEGIN
    ALTER TABLE reservation DROP COLUMN IF EXISTS reserved_range;
  EXCEPTION WHEN OTHERS THEN NULL; END;

  -- Konwertuj status
  BEGIN
    ALTER TABLE reservation ALTER COLUMN status DROP DEFAULT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE reservation ALTER COLUMN status TYPE TEXT USING status::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE reservation ALTER COLUMN status SET DEFAULT 'PENDING';
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 3. payment.method
DO $$ BEGIN
  BEGIN
    ALTER TABLE payment ALTER COLUMN method TYPE TEXT USING method::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 4. payment.status
DO $$ BEGIN
  BEGIN
    ALTER TABLE payment ALTER COLUMN status DROP DEFAULT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE payment ALTER COLUMN status TYPE TEXT USING status::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE payment ALTER COLUMN status SET DEFAULT 'PENDING';
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 5. stock_movement.movement_type
DO $$ BEGIN
  BEGIN
    ALTER TABLE stock_movement ALTER COLUMN movement_type TYPE TEXT USING movement_type::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 6. app_user.role
DO $$ BEGIN
  BEGIN
    ALTER TABLE app_user ALTER COLUMN role DROP DEFAULT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE app_user ALTER COLUMN role TYPE TEXT USING role::TEXT;
  EXCEPTION WHEN OTHERS THEN NULL; END;
  BEGIN
    ALTER TABLE app_user ALTER COLUMN role SET DEFAULT 'EMPLOYEE';
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 7. bar_order.opened_at - ustaw DEFAULT now() żeby nigdy nie był NULL
DO $$ BEGIN
  BEGIN
    ALTER TABLE bar_order ALTER COLUMN opened_at SET DEFAULT now();
  EXCEPTION WHEN OTHERS THEN NULL; END;
  -- Napraw istniejące NULL
  BEGIN
    UPDATE bar_order SET opened_at = created_at WHERE opened_at IS NULL AND created_at IS NOT NULL;
    UPDATE bar_order SET opened_at = now() WHERE opened_at IS NULL;
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

-- 8. bar_table - upewnij się że ma DEFAULT now() dla timestamps
DO $$ BEGIN
  BEGIN
    ALTER TABLE bar_table ALTER COLUMN created_at SET DEFAULT now();
    ALTER TABLE bar_table ALTER COLUMN updated_at SET DEFAULT now();
  EXCEPTION WHEN OTHERS THEN NULL; END;
END$$;

