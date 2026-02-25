-- V6: Napraw kolumnę reservation.status - usuń constraint EXCLUDE (który blokował
--     konwersję z enum na TEXT) i skonwertuj status na TEXT.
--
-- Constraint reservation_no_overlap używa kolumny status w klauzuli WHERE,
-- co uniemożliwiało ALTER COLUMN ... TYPE TEXT przez V3.

-- 1) Usuń constraint EXCLUDE który blokuje ALTER COLUMN
ALTER TABLE reservation DROP CONSTRAINT IF EXISTS reservation_no_overlap;

-- 2) Skonwertuj status z reservation_status enum na TEXT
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

