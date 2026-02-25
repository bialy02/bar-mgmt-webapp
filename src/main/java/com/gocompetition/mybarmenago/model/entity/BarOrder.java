package com.gocompetition.mybarmenago.model.entity;

import org.springframework.data.relational.core.mapping.Table;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.annotation.Id;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("bar_order")
public class BarOrder {

    @Id
    private UUID id;

    @Column("table_id")
    private UUID tableId;

    @Column("reservation_id")
    private UUID reservationId;

    @Column("status")
    private String status = "NEW";

    @Column("created_by")
    private UUID createdBy;

    @Column("assigned_to")
    private UUID assignedTo;

    @Column("opened_at")
    private OffsetDateTime openedAt = OffsetDateTime.now();

    @Column("closed_at")
    private OffsetDateTime closedAt;

    @Column("subtotal_gross")
    private BigDecimal subtotalGross = BigDecimal.ZERO;

    @Column("discount_gross")
    private BigDecimal discountGross = BigDecimal.ZERO;

    @Column("total_gross")
    private BigDecimal totalGross = BigDecimal.ZERO;

    @Column("notes")
    private String notes;

    @Column("created_at")
    private OffsetDateTime createdAt;

    @Column("updated_at")
    private OffsetDateTime updatedAt;

    // getters/setters

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getTableId() { return tableId; }
    public void setTableId(UUID tableId) { this.tableId = tableId; }
    public UUID getReservationId() { return reservationId; }
    public void setReservationId(UUID reservationId) { this.reservationId = reservationId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public UUID getAssignedTo() { return assignedTo; }
    public void setAssignedTo(UUID assignedTo) { this.assignedTo = assignedTo; }
    public OffsetDateTime getOpenedAt() { return openedAt; }
    public void setOpenedAt(OffsetDateTime openedAt) { this.openedAt = openedAt; }
    public OffsetDateTime getClosedAt() { return closedAt; }
    public void setClosedAt(OffsetDateTime closedAt) { this.closedAt = closedAt; }
    public BigDecimal getSubtotalGross() { return subtotalGross; }
    public void setSubtotalGross(BigDecimal subtotalGross) { this.subtotalGross = subtotalGross; }
    public BigDecimal getDiscountGross() { return discountGross; }
    public void setDiscountGross(BigDecimal discountGross) { this.discountGross = discountGross; }
    public BigDecimal getTotalGross() { return totalGross; }
    public void setTotalGross(BigDecimal totalGross) { this.totalGross = totalGross; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}

