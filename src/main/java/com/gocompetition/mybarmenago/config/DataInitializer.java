package com.gocompetition.mybarmenago.config;

import com.gocompetition.mybarmenago.model.entity.AppUser;
import com.gocompetition.mybarmenago.model.entity.InventoryItem;
import com.gocompetition.mybarmenago.model.entity.MenuItem;
import com.gocompetition.mybarmenago.model.enums.UserRole;
import com.gocompetition.mybarmenago.repository.AppUserRepository;
import com.gocompetition.mybarmenago.repository.InventoryRepository;
import com.gocompetition.mybarmenago.repository.MenuItemRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Component
public class DataInitializer {

    private static final UUID DEFAULT_CATEGORY_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    private final MenuItemRepository menuItemRepository;
    private final InventoryRepository inventoryRepository;
    private final AppUserRepository appUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbc;

    public DataInitializer(MenuItemRepository menuItemRepository,
                           InventoryRepository inventoryRepository,
                           AppUserRepository appUserRepository,
                           PasswordEncoder passwordEncoder,
                           JdbcTemplate jdbc) {
        this.menuItemRepository = menuItemRepository;
        this.inventoryRepository = inventoryRepository;
        this.appUserRepository = appUserRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbc = jdbc;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void init() {
        // Konwertuj enum kolumny na TEXT (niezależnie od statusu migracji Flyway)
        ensureEnumsAsText();
        // Upewnij się że domyślna kategoria istnieje (failsafe obok migracji)
        ensureDefaultCategory();

        // seed menu if empty
        if (menuItemRepository.count() == 0) {
            java.time.OffsetDateTime now = java.time.OffsetDateTime.now();
            MenuItem m1 = new MenuItem();
            m1.setName("Espresso");
            m1.setDescription("Mocna kawa");
            m1.setPriceGross(new BigDecimal("8.00"));
            m1.setVatRate(BigDecimal.ZERO);
            m1.setCategoryId(DEFAULT_CATEGORY_ID);
            m1.setAvailable(true);
            m1.setActive(true);
            m1.setCreatedAt(now);
            m1.setUpdatedAt(now);

            MenuItem m2 = new MenuItem();
            m2.setName("Cappuccino");
            m2.setDescription("Kawa z mlekiem");
            m2.setPriceGross(new BigDecimal("12.00"));
            m2.setVatRate(BigDecimal.ZERO);
            m2.setCategoryId(DEFAULT_CATEGORY_ID);
            m2.setAvailable(true);
            m2.setActive(true);
            m2.setCreatedAt(now);
            m2.setUpdatedAt(now);

            menuItemRepository.save(m1);
            menuItemRepository.save(m2);
        }

        if (inventoryRepository.count() == 0) {
            java.time.OffsetDateTime now = java.time.OffsetDateTime.now();
            InventoryItem i1 = new InventoryItem();
            i1.setName("Cukier");
            i1.setUnit("g");
            i1.setCreatedAt(now);
            i1.setUpdatedAt(now);
            inventoryRepository.save(i1);
        }

        // Seed domyślnego admina jeśli tabela pusta
        if (appUserRepository.findByEmail("admin@bar.pl").isEmpty()) {
            java.time.OffsetDateTime now = java.time.OffsetDateTime.now();
            AppUser admin = new AppUser();
            admin.setEmail("admin@bar.pl");
            admin.setPasswordHash(passwordEncoder.encode("admin123"));
            admin.setFullName("Administrator");
            admin.setRole(UserRole.ADMIN);
            admin.setActive(true);
            admin.setCreatedAt(now);
            admin.setUpdatedAt(now);
            appUserRepository.save(admin);
            System.out.println(">>> [DataInitializer] Utworzono konto admin: admin@bar.pl / admin123");
        }
    }

    private void ensureEnumsAsText() {
        convertColumnToText("bar_order",      "status");
        convertColumnToText("reservation",    "status");
        convertColumnToText("payment",        "method");
        convertColumnToText("payment",        "status");
        convertColumnToText("stock_movement", "movement_type");
        convertColumnToText("app_user",       "role");
    }

    private void convertColumnToText(String table, String column) {
        try {
            String dataType = jdbc.queryForObject(
                "SELECT udt_name FROM information_schema.columns " +
                "WHERE table_name = ? AND column_name = ?",
                String.class, table, column);
            // udt_name = 'text' gdy TEXT, lub nazwa enuma gdy enum
            if (!"text".equals(dataType) && !"varchar".equals(dataType)) {
                // Dla reservation: usuń wszystkie EXCLUDE constraints + generated columns
                if ("reservation".equals(table)) {
                    // Usuń wszystkie EXCLUDE constraints
                    try {
                        List<String> constraints = jdbc.queryForList(
                            "SELECT conname FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid " +
                            "WHERE t.relname = 'reservation' AND c.contype = 'x'",
                            String.class);
                        for (String c : constraints) {
                            try { jdbc.execute("ALTER TABLE reservation DROP CONSTRAINT IF EXISTS \"" + c + "\""); } catch (Exception ignored) {}
                        }
                    } catch (Exception ignored) {}
                    try { jdbc.execute("ALTER TABLE reservation DROP CONSTRAINT IF EXISTS reservation_no_overlap"); } catch (Exception ignored) {}
                    // Usuń wszystkie GENERATED ALWAYS kolumny
                    try {
                        List<String> genCols = jdbc.queryForList(
                            "SELECT column_name FROM information_schema.columns " +
                            "WHERE table_name = 'reservation' AND is_generated = 'ALWAYS'",
                            String.class);
                        for (String c : genCols) {
                            try { jdbc.execute("ALTER TABLE reservation DROP COLUMN IF EXISTS \"" + c + "\""); } catch (Exception ignored) {}
                        }
                    } catch (Exception ignored) {}
                    try { jdbc.execute("ALTER TABLE reservation DROP COLUMN IF EXISTS reserved_range"); } catch (Exception ignored) {}
                }
                // Próba bezpośrednia
                try {
                    jdbc.execute("ALTER TABLE \"" + table + "\" " +
                        "ALTER COLUMN \"" + column + "\" TYPE TEXT USING \"" + column + "\"::TEXT");
                    System.out.println(">>> [DataInitializer] Converted " + table + "." + column + " to TEXT");
                } catch (Exception inner) {
                    // Spróbuj DROP DEFAULT najpierw
                    try { jdbc.execute("ALTER TABLE \"" + table + "\" ALTER COLUMN \"" + column + "\" DROP DEFAULT"); } catch (Exception ignored2) {}
                    try {
                        jdbc.execute("ALTER TABLE \"" + table + "\" " +
                            "ALTER COLUMN \"" + column + "\" TYPE TEXT USING \"" + column + "\"::TEXT");
                        System.out.println(">>> [DataInitializer] Converted " + table + "." + column + " to TEXT (after drop default)");
                    } catch (Exception e2) {
                        System.err.println(">>> [DataInitializer] FAILED to convert " + table + "." + column + ": " + e2.getMessage());
                    }
                }
            }
        } catch (Exception e) {
            System.err.println(">>> [DataInitializer] Could not convert " + table + "." + column + ": " + e.getMessage());
        }
    }

    private void ensureDefaultCategory() {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM menu_category WHERE id = ?",
                Integer.class,
                DEFAULT_CATEGORY_ID);
        if (count == null || count == 0) {
            jdbc.update(
                "INSERT INTO menu_category (id, name, sort_order, is_active, created_at, updated_at) " +
                "VALUES (?, 'Ogólne', 0, TRUE, now(), now())",
                DEFAULT_CATEGORY_ID);
            System.out.println(">>> [DataInitializer] Utworzono domyślną kategorię 'Ogólne'");
        }
    }
}

