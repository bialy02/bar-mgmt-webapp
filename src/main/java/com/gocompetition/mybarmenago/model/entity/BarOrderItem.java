package com.gocompetition.mybarmenago.model.entity;

import org.springframework.data.relational.core.mapping.Table;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.annotation.Id;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bar_order_item")
public class BarOrderItem {

    @Id
    private UUID id;

    @Column("order_id")
    private UUID orderId;

    @Column("menu_item_id")
    private UUID menuItemId;

    @Column("item_name")
    private String itemName;

    @Column("unit_price_gross")
    private BigDecimal unitPriceGross;

    @Column("quantity")
    private Integer quantity;

    @Column("line_subtotal_gross")
    private BigDecimal lineSubtotalGross;

    @Column("line_discount_gross")
    private BigDecimal lineDiscountGross;

    @Column("line_total_gross")
    private BigDecimal lineTotalGross;

    @Column("notes")
    private String notes;

    @Column("created_at")
    private OffsetDateTime createdAt;

    // getters/setters

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getOrderId() { return orderId; }
    public void setOrderId(UUID orderId) { this.orderId = orderId; }
    public UUID getMenuItemId() { return menuItemId; }
    public void setMenuItemId(UUID menuItemId) { this.menuItemId = menuItemId; }
    public String getItemName() { return itemName; }
    public void setItemName(String itemName) { this.itemName = itemName; }
    public BigDecimal getUnitPriceGross() { return unitPriceGross; }
    public void setUnitPriceGross(BigDecimal unitPriceGross) { this.unitPriceGross = unitPriceGross; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public BigDecimal getLineSubtotalGross() { return lineSubtotalGross; }
    public void setLineSubtotalGross(BigDecimal lineSubtotalGross) { this.lineSubtotalGross = lineSubtotalGross; }
    public BigDecimal getLineDiscountGross() { return lineDiscountGross; }
    public void setLineDiscountGross(BigDecimal lineDiscountGross) { this.lineDiscountGross = lineDiscountGross; }
    public BigDecimal getLineTotalGross() { return lineTotalGross; }
    public void setLineTotalGross(BigDecimal lineTotalGross) { this.lineTotalGross = lineTotalGross; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}

