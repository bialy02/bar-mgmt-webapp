-- V3: Konwertuj kolumny PostgreSQL ENUM na TEXT
-- Spring Data JDBC wysyła String (VARCHAR), PostgreSQL enum wymaga rzutowania.
-- Zmiana na TEXT eliminuje problem raz na zawsze.

ALTER TABLE bar_order
    ALTER COLUMN status TYPE TEXT USING status::TEXT;

ALTER TABLE reservation
    ALTER COLUMN status TYPE TEXT USING status::TEXT;

ALTER TABLE payment
    ALTER COLUMN method TYPE TEXT USING method::TEXT,
    ALTER COLUMN status TYPE TEXT USING status::TEXT;

ALTER TABLE stock_movement
    ALTER COLUMN movement_type TYPE TEXT USING movement_type::TEXT;

ALTER TABLE app_user
    ALTER COLUMN role TYPE TEXT USING role::TEXT;

