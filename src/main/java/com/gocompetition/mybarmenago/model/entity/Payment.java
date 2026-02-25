package com.gocompetition.mybarmenago.model.entity;

import org.springframework.data.relational.core.mapping.Table;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.annotation.Id;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("payment")
public class Payment {

    @Id
    private UUID id;

    @Column("order_id")
    private UUID orderId;

    @Column("method")
    private String method;

    @Column("status")
    private String status = "PENDING";

    @Column("amount_gross")
    private BigDecimal amountGross;

    @Column("currency")
    private String currency = "PLN";

    @Column("external_ref")
    private String externalRef;

    @Column("paid_at")
    private OffsetDateTime paidAt;

    @Column("created_by")
    private UUID createdBy;

    @Column("created_at")
    private OffsetDateTime createdAt;

    // getters/setters

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getOrderId() { return orderId; }
    public void setOrderId(UUID orderId) { this.orderId = orderId; }
    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getAmountGross() { return amountGross; }
    public void setAmountGross(BigDecimal amountGross) { this.amountGross = amountGross; }
    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }
    public String getExternalRef() { return externalRef; }
    public void setExternalRef(String externalRef) { this.externalRef = externalRef; }
    public OffsetDateTime getPaidAt() { return paidAt; }
    public void setPaidAt(OffsetDateTime paidAt) { this.paidAt = paidAt; }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}

