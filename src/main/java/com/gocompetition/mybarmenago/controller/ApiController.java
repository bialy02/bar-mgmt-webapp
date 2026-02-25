package com.gocompetition.mybarmenago.controller;

import com.gocompetition.mybarmenago.model.entity.*;
import com.gocompetition.mybarmenago.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
public class ApiController {

    private final MenuItemRepository menuItemRepository;
    private final ReservationRepository reservationRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final InventoryRepository inventoryRepository;
    private final PaymentRepository paymentRepository;
    private final BarTableRepository barTableRepository;

    public ApiController(MenuItemRepository menuItemRepository,
                         ReservationRepository reservationRepository,
                         OrderRepository orderRepository,
                         OrderItemRepository orderItemRepository,
                         InventoryRepository inventoryRepository,
                         PaymentRepository paymentRepository,
                         BarTableRepository barTableRepository) {
        this.menuItemRepository = menuItemRepository;
        this.reservationRepository = reservationRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.inventoryRepository = inventoryRepository;
        this.paymentRepository = paymentRepository;
        this.barTableRepository = barTableRepository;
    }



    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        Map<String, Object> info = new HashMap<>();
        info.put("status", "ok");
        info.put("time", OffsetDateTime.now().toString());
        return ResponseEntity.ok(info);
    }



    @GetMapping("/tables")
    public ResponseEntity<List<TableDto>> tables() {
        List<TableDto> list = new ArrayList<>();
        for (BarTable t : barTableRepository.findAll()) {
            // dołącz aktywne zamówienie do stolika jeśli istnieje (nie PAID, nie CANCELLED)
            Optional<BarOrder> activeOrder = orderRepository.findActiveByTableId(t.getId());
            UUID activeOrderId = activeOrder.map(BarOrder::getId).orElse(null);
            String activeOrderStatus = activeOrder.map(BarOrder::getStatus).orElse(null);
            list.add(new TableDto(t.getId(), t.getCode(), t.getSeats(), t.getLocation(),
                    t.isActive(), activeOrderId, activeOrderStatus));
        }
        return ResponseEntity.ok(list);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/tables")
    public ResponseEntity<TableDto> createTable(@RequestBody CreateTableRequest req) {
        OffsetDateTime now = OffsetDateTime.now();
        BarTable t = new BarTable();
        t.setCode(req.code());
        t.setSeats(req.seats());
        t.setLocation(req.location());
        t.setActive(true);
        t.setCreatedAt(now);
        t.setUpdatedAt(now);
        BarTable saved = barTableRepository.save(t);
        return ResponseEntity.ok(new TableDto(saved.getId(), saved.getCode(), saved.getSeats(),
                saved.getLocation(), saved.isActive(), null, null));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/tables/{id}")
    public ResponseEntity<TableDto> updateTable(@PathVariable UUID id,
                                                @RequestBody CreateTableRequest req) {
        return barTableRepository.findById(id).map(t -> {
            if (req.code() != null)     t.setCode(req.code());
            if (req.seats() != null)    t.setSeats(req.seats());
            if (req.location() != null) t.setLocation(req.location());
            if (req.active() != null)   t.setActive(req.active());
            t.setUpdatedAt(OffsetDateTime.now());
            BarTable saved = barTableRepository.save(t);
            return ResponseEntity.ok(new TableDto(saved.getId(), saved.getCode(), saved.getSeats(),
                    saved.getLocation(), saved.isActive(), null, null));
        }).orElse(ResponseEntity.notFound().build());
    }



    @GetMapping("/orders/{orderId}/items")
    public ResponseEntity<List<OrderItemDto>> getOrderItems(@PathVariable UUID orderId) {
        List<OrderItemDto> items = orderItemRepository.findByOrderId(orderId)
            .stream().map(this::toOrderItemDto).toList();
        return ResponseEntity.ok(items);
    }

    /** Dodaje produkt do zamówienia (i przelicza sumę) */
    @PostMapping("/orders/{orderId}/items")
    public ResponseEntity<OrderWithItemsDto> addItemToOrder(@PathVariable UUID orderId,
                                                            @RequestBody AddItemRequest req) {
        BarOrder order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Order not found"));

        MenuItem menuItem = menuItemRepository.findById(req.menuItemId())
            .orElseThrow(() -> new RuntimeException("MenuItem not found"));

        int addQty = req.quantity() != null && req.quantity() > 0 ? req.quantity() : 1;

        // Szukaj istniejącej pozycji z tym samym produktem
        List<BarOrderItem> existing = orderItemRepository.findByOrderId(orderId);
        Optional<BarOrderItem> existingItem = existing.stream()
            .filter(i -> menuItem.getId().equals(i.getMenuItemId()))
            .findFirst();

        BarOrderItem item;
        if (existingItem.isPresent()) {
            item = existingItem.get();
            int newQty = item.getQuantity() + addQty;
            item.setQuantity(newQty);
            BigDecimal lineTotal = menuItem.getPriceGross().multiply(BigDecimal.valueOf(newQty));
            item.setLineSubtotalGross(lineTotal);
            item.setLineDiscountGross(BigDecimal.ZERO);
            item.setLineTotalGross(lineTotal);
        } else {
            item = new BarOrderItem();
            item.setOrderId(orderId);
            item.setMenuItemId(menuItem.getId());
            item.setItemName(menuItem.getName());
            item.setUnitPriceGross(menuItem.getPriceGross());
            item.setQuantity(addQty);
            item.setNotes(req.notes());
            item.setCreatedAt(OffsetDateTime.now());
            BigDecimal lineTotal = menuItem.getPriceGross().multiply(BigDecimal.valueOf(addQty));
            item.setLineSubtotalGross(lineTotal);
            item.setLineDiscountGross(BigDecimal.ZERO);
            item.setLineTotalGross(lineTotal);
        }
        orderItemRepository.save(item);

        // przelicz sumę zamówienia
        recalcOrder(order);

        return ResponseEntity.ok(toOrderWithItems(order));
    }

    /** Usuwa pozycję z zamówienia (całkowicie) */
    @DeleteMapping("/orders/{orderId}/items/{itemId}")
    public ResponseEntity<OrderWithItemsDto> removeItemFromOrder(@PathVariable UUID orderId,
                                                                  @PathVariable UUID itemId) {
        orderItemRepository.deleteById(itemId);
        BarOrder order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Order not found"));
        recalcOrder(order);
        return ResponseEntity.ok(toOrderWithItems(order));
    }

    /** Dekrementuje ilość pozycji o 1; jeśli ilość == 1, usuwa pozycję */
    @PatchMapping("/orders/{orderId}/items/{itemId}/decrement")
    public ResponseEntity<OrderWithItemsDto> decrementItem(@PathVariable UUID orderId,
                                                           @PathVariable UUID itemId) {
        BarOrderItem item = orderItemRepository.findById(itemId)
            .orElseThrow(() -> new RuntimeException("Item not found"));
        if (item.getQuantity() <= 1) {
            orderItemRepository.deleteById(itemId);
        } else {
            int newQty = item.getQuantity() - 1;
            item.setQuantity(newQty);
            BigDecimal lineTotal = item.getUnitPriceGross().multiply(BigDecimal.valueOf(newQty));
            item.setLineSubtotalGross(lineTotal);
            item.setLineDiscountGross(BigDecimal.ZERO);
            item.setLineTotalGross(lineTotal);
            orderItemRepository.save(item);
        }
        BarOrder order = orderRepository.findById(orderId)
            .orElseThrow(() -> new RuntimeException("Order not found"));
        recalcOrder(order);
        return ResponseEntity.ok(toOrderWithItems(order));
    }

    /** Otwiera nowe zamówienie dla stolika */
    @PostMapping("/tables/{tableId}/open-order")
    public ResponseEntity<OrderWithItemsDto> openOrderForTable(@PathVariable UUID tableId) {
        BarTable table = barTableRepository.findById(tableId)
            .orElseThrow(() -> new RuntimeException("Table not found"));

        // sprawdź czy nie ma już otwartego zamówienia (nie PAID i nie CANCELLED)
        Optional<BarOrder> existing = orderRepository.findActiveByTableId(tableId);
        if (existing.isPresent()) {
            return ResponseEntity.ok(toOrderWithItems(existing.get()));
        }

        BarOrder order = new BarOrder();
        order.setTableId(table.getId());
        order.setStatus("NEW");
        OffsetDateTime now = OffsetDateTime.now();
        order.setOpenedAt(now);
        order.setCreatedAt(now);
        order.setUpdatedAt(now);
        order.setTotalGross(BigDecimal.ZERO);
        order.setSubtotalGross(BigDecimal.ZERO);
        order.setDiscountGross(BigDecimal.ZERO);
        BarOrder saved = orderRepository.save(order);
        return ResponseEntity.ok(toOrderWithItems(saved));
    }

    private void recalcOrder(BarOrder order) {
        List<BarOrderItem> items = orderItemRepository.findByOrderId(order.getId());
        BigDecimal total = items.stream()
            .map(i -> i.getLineTotalGross() != null ? i.getLineTotalGross() : BigDecimal.ZERO)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setSubtotalGross(total);
        order.setTotalGross(total);
        order.setUpdatedAt(OffsetDateTime.now());
        orderRepository.save(order);
    }

    private OrderWithItemsDto toOrderWithItems(BarOrder o) {
        List<OrderItemDto> items = orderItemRepository.findByOrderId(o.getId())
            .stream().map(this::toOrderItemDto).toList();
        return new OrderWithItemsDto(o.getId(), o.getTableId(), o.getStatus(),
                o.getTotalGross(), items);
    }

    private OrderItemDto toOrderItemDto(BarOrderItem i) {
        return new OrderItemDto(i.getId(), i.getMenuItemId(), i.getItemName(),
                i.getUnitPriceGross(), i.getQuantity(), i.getLineTotalGross(), i.getNotes());
    }



    @GetMapping("/menu")
    public ResponseEntity<List<MenuItemDto>> menu() {
        List<MenuItemDto> items = new ArrayList<>();
        for (MenuItem m : menuItemRepository.findAll()) {
            if (m.isActive()) items.add(toMenuDto(m));
        }
        return ResponseEntity.ok(items);
    }

    // UUID domyślnej kategorii "Ogólne" wstawionej przez V2 migrację
    private static final UUID DEFAULT_CATEGORY_ID =
            UUID.fromString("00000000-0000-0000-0000-000000000001");

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/menu")
    public ResponseEntity<MenuItemDto> createMenuItem(@RequestBody CreateMenuItemRequest req) {
        OffsetDateTime now = OffsetDateTime.now();
        MenuItem m = new MenuItem();
        m.setName(req.name());
        m.setDescription(req.description());
        m.setPriceGross(req.priceGross() != null ? req.priceGross() : BigDecimal.ZERO);
        m.setAvailable(req.isAvailable() != null ? req.isAvailable() : true);
        m.setActive(true);
        m.setCategoryId(req.categoryId() != null ? req.categoryId() : DEFAULT_CATEGORY_ID);
        m.setVatRate(BigDecimal.ZERO);
        m.setCreatedAt(now);
        m.setUpdatedAt(now);
        return ResponseEntity.ok(toMenuDto(menuItemRepository.save(m)));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PutMapping("/menu/{id}")
    public ResponseEntity<MenuItemDto> updateMenuItem(@PathVariable UUID id,
                                                      @RequestBody CreateMenuItemRequest req) {
        return menuItemRepository.findById(id).map(m -> {
            if (req.name() != null)        m.setName(req.name());
            if (req.description() != null) m.setDescription(req.description());
            if (req.priceGross() != null)  m.setPriceGross(req.priceGross());
            if (req.isAvailable() != null) m.setAvailable(req.isAvailable());
            m.setUpdatedAt(OffsetDateTime.now());
            return ResponseEntity.ok(toMenuDto(menuItemRepository.save(m)));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/menu/{id}")
    public ResponseEntity<Void> deleteMenuItem(@PathVariable UUID id) {
        return menuItemRepository.findById(id).map(m -> {
            m.setActive(false);
            m.setAvailable(false);
            menuItemRepository.save(m);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }

    private MenuItemDto toMenuDto(MenuItem m) {
        return new MenuItemDto(m.getId(), m.getName(), m.getDescription(), m.getPriceGross(), m.isAvailable());
    }



    @GetMapping("/reservations")
    public ResponseEntity<List<ReservationDto>> reservations() {
        List<ReservationDto> list = new ArrayList<>();
        for (Reservation r : reservationRepository.findAll()) list.add(toResDto(r));
        return ResponseEntity.ok(list);
    }

    @PostMapping("/reservations")
    public ResponseEntity<ReservationDto> createReservation(@RequestBody CreateReservationRequest req) {
        OffsetDateTime now = OffsetDateTime.now();
        Reservation r = new Reservation();
        r.setCustomerName(req.customerName());
        r.setCustomerPhone(req.customerPhone());
        r.setCustomerEmail(req.customerEmail());
        r.setPartySize(req.partySize());
        r.setStartTime(req.startTime());
        r.setEndTime(req.endTime());
        r.setNotes(req.notes());
        r.setStatus("PENDING");
        r.setCreatedAt(now);
        r.setUpdatedAt(now);
        return ResponseEntity.ok(toResDto(reservationRepository.save(r)));
    }

    private ReservationDto toResDto(Reservation r) {
        return new ReservationDto(r.getId(), r.getCustomerName(), r.getCustomerPhone(),
                r.getCustomerEmail(), r.getPartySize(), r.getStartTime(), r.getEndTime(),
                r.getNotes(), r.getStatus() != null ? r.getStatus() : "PENDING");
    }


    @GetMapping("/orders")
    public ResponseEntity<List<OrderDto>> orders() {
        List<OrderDto> list = new ArrayList<>();
        for (BarOrder o : orderRepository.findAll()) {
            Payment payment = paymentRepository.findByOrderId(o.getId())
                    .stream().filter(p -> "COMPLETED".equals(p.getStatus()))
                    .findFirst().orElse(null);
            list.add(toOrderDto(o, payment != null ? payment.getMethod() : null,
                    payment != null ? payment.getPaidAt() : null));
        }
        return ResponseEntity.ok(list);
    }

    private OrderDto toOrderDto(BarOrder o, String paymentMethod, OffsetDateTime paidAt) {
        return new OrderDto(o.getId(), o.getTableId(), o.getStatus(), o.getTotalGross(),
                paymentMethod, paidAt);
    }

    @PostMapping("/orders")
    public ResponseEntity<OrderDto> createOrder(@RequestBody CreateOrderRequest req) {
        OffsetDateTime now = OffsetDateTime.now();
        BarOrder o = new BarOrder();
        o.setTableId(req.tableId());
        o.setStatus("NEW");
        o.setOpenedAt(now);
        o.setCreatedAt(now);
        o.setUpdatedAt(now);
        o.setSubtotalGross(BigDecimal.ZERO);
        o.setDiscountGross(BigDecimal.ZERO);
        o.setTotalGross(req.totalGross() != null ? req.totalGross() : BigDecimal.ZERO);
        BarOrder saved = orderRepository.save(o);
        return ResponseEntity.ok(toOrderDto(saved, null, null));
    }

    @PutMapping("/orders/{id}/status")
    public ResponseEntity<OrderDto> updateOrderStatus(@PathVariable UUID id,
                                                       @RequestBody Map<String, String> body) {
        return orderRepository.findById(id).map(o -> {
            String newStatus = body.get("status");
            if (newStatus != null) o.setStatus(newStatus);
            OffsetDateTime now = OffsetDateTime.now();
            o.setUpdatedAt(now);
            // zamknij przy PAID lub CANCELLED
            if ("PAID".equals(o.getStatus()) || "CANCELLED".equals(o.getStatus())) {
                o.setClosedAt(now);
            }
            BarOrder saved = orderRepository.save(o);
            return ResponseEntity.ok(toOrderDto(saved, null, null));
        }).orElse(ResponseEntity.notFound().build());
    }

    /**
     * Rozlicza zamówienie: ustawia PAID, tworzy rekord płatności COMPLETED.
     * Body: { "method": "CASH" | "CARD" | "BLIK" | "TRANSFER" | "OTHER" }
     */
    @PostMapping("/orders/{id}/pay")
    public ResponseEntity<OrderDto> payOrder(@PathVariable UUID id,
                                              @RequestBody Map<String, String> body) {
        return orderRepository.findById(id).map(o -> {
            OffsetDateTime now = OffsetDateTime.now();

            // 1) Ustaw status PAID i zamknij zamówienie
            o.setStatus("PAID");
            o.setClosedAt(now);
            o.setUpdatedAt(now);
            BarOrder saved = orderRepository.save(o);

            // 2) Utwórz rekord płatności COMPLETED
            String method = body.getOrDefault("method", "CASH");

            Payment payment = new Payment();
            payment.setOrderId(saved.getId());
            payment.setMethod(method);
            payment.setStatus("COMPLETED");
            payment.setAmountGross(saved.getTotalGross() != null ? saved.getTotalGross() : BigDecimal.ZERO);
            payment.setCurrency("PLN");
            payment.setPaidAt(now);
            payment.setCreatedAt(now);
            Payment savedPayment = paymentRepository.save(payment);

            return ResponseEntity.ok(toOrderDto(saved, savedPayment.getMethod(), savedPayment.getPaidAt()));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ── INVENTORY ─────────────────────────────────────────────────────────────

    @GetMapping("/inventory")
    public ResponseEntity<List<InventoryDto>> inventory() {
        List<InventoryDto> list = new ArrayList<>();
        for (InventoryItem i : inventoryRepository.findAll())
            list.add(new InventoryDto(i.getId(), i.getName(), i.getUnit(), i.getSku(), i.isActive()));
        return ResponseEntity.ok(list);
    }

    @PostMapping("/inventory")
    public ResponseEntity<InventoryDto> createInventoryItem(@RequestBody CreateInventoryRequest req) {
        OffsetDateTime now = OffsetDateTime.now();
        InventoryItem item = new InventoryItem();
        item.setName(req.name());
        item.setUnit(req.unit() != null ? req.unit() : "pcs");
        item.setSku(req.sku());
        item.setActive(true);
        item.setCreatedAt(now);
        item.setUpdatedAt(now);
        InventoryItem saved = inventoryRepository.save(item);
        return ResponseEntity.ok(new InventoryDto(saved.getId(), saved.getName(), saved.getUnit(), saved.getSku(), saved.isActive()));
    }

    // ── PAYMENTS ──────────────────────────────────────────────────────────────

    @GetMapping("/payments")
    public ResponseEntity<List<PaymentDto>> payments() {
        List<PaymentDto> list = new ArrayList<>();
        for (Payment p : paymentRepository.findAll()) list.add(toPaymentDto(p));
        return ResponseEntity.ok(list);
    }

    @PostMapping("/payments")
    public ResponseEntity<PaymentDto> createPayment(@RequestBody CreatePaymentRequest req) {
        Payment p = new Payment();
        p.setOrderId(req.orderId());
        p.setMethod(req.method());
        p.setAmountGross(req.amountGross() != null ? req.amountGross() : BigDecimal.ZERO);
        p.setCurrency("PLN");
        p.setStatus("PENDING");
        p.setCreatedAt(OffsetDateTime.now());
        return ResponseEntity.ok(toPaymentDto(paymentRepository.save(p)));
    }

    private PaymentDto toPaymentDto(Payment p) {
        return new PaymentDto(p.getId(), p.getOrderId(),
                p.getMethod(),
                p.getStatus(),
                p.getAmountGross(), p.getCurrency(), p.getPaidAt());
    }

    // ── DTOs & Requests ───────────────────────────────────────────────────────

    public record TableDto(UUID id, String code, Integer seats, String location,
                           boolean active, UUID activeOrderId, String activeOrderStatus) {}
    public record CreateTableRequest(String code, Integer seats, String location, Boolean active) {}

    public record OrderWithItemsDto(UUID id, UUID tableId, String status,
                                    BigDecimal totalGross, List<OrderItemDto> items) {}
    public record OrderItemDto(UUID id, UUID menuItemId, String itemName,
                               BigDecimal unitPriceGross, Integer quantity,
                               BigDecimal lineTotalGross, String notes) {}
    public record AddItemRequest(UUID menuItemId, Integer quantity, String notes) {}

    public record MenuItemDto(UUID id, String name, String description, BigDecimal priceGross, boolean isAvailable) {}
    public record CreateMenuItemRequest(String name, String description, BigDecimal priceGross,
                                        Boolean isAvailable, UUID categoryId) {}

    public record ReservationDto(UUID id, String customerName, String customerPhone, String customerEmail,
                                 int partySize, OffsetDateTime startTime, OffsetDateTime endTime,
                                 String notes, String status) {}
    public record CreateReservationRequest(String customerName, String customerPhone, String customerEmail,
                                           int partySize, OffsetDateTime startTime, OffsetDateTime endTime,
                                           String notes) {}

    public record OrderDto(UUID id, UUID tableId, String status, BigDecimal totalGross,
                           String paymentMethod, OffsetDateTime paidAt) {}
    public record CreateOrderRequest(UUID tableId, List<UUID> itemIds, BigDecimal totalGross) {}

    public record InventoryDto(UUID id, String name, String unit, String sku, boolean isActive) {}
    public record CreateInventoryRequest(String name, String unit, String sku) {}

    public record PaymentDto(UUID id, UUID orderId, String method, String status,
                             BigDecimal amountGross, String currency, OffsetDateTime paidAt) {}
    public record CreatePaymentRequest(UUID orderId, String method, BigDecimal amountGross) {}
}
