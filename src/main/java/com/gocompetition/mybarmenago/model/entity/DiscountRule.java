package com.gocompetition.mybarmenago.model.entity;

import org.springframework.data.relational.core.mapping.Table;
import org.springframework.data.relational.core.mapping.Column;
import org.springframework.data.annotation.Id;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Table("discount_rule")
public class DiscountRule {

    @Id
    private UUID id;

    @Column("name")
    private String name;

    @Column("is_active")
    private boolean isActive = true;

    @Column("starts_at")
    private OffsetDateTime startsAt;

    @Column("ends_at")
    private OffsetDateTime endsAt;

    @Column("weekday_mask")
    private Integer weekdayMask = 127;

    @Column("time_from")
    private java.time.LocalTime timeFrom;

    @Column("time_to")
    private java.time.LocalTime timeTo;

    @Column("percent_off")
    private BigDecimal percentOff;

    @Column("created_at")
    private OffsetDateTime createdAt;

    @Column("updated_at")
    private OffsetDateTime updatedAt;

    // getters/setters

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }
    public OffsetDateTime getStartsAt() { return startsAt; }
    public void setStartsAt(OffsetDateTime startsAt) { this.startsAt = startsAt; }
    public OffsetDateTime getEndsAt() { return endsAt; }
    public void setEndsAt(OffsetDateTime endsAt) { this.endsAt = endsAt; }
    public Integer getWeekdayMask() { return weekdayMask; }
    public void setWeekdayMask(Integer weekdayMask) { this.weekdayMask = weekdayMask; }
    public java.time.LocalTime getTimeFrom() { return timeFrom; }
    public void setTimeFrom(java.time.LocalTime timeFrom) { this.timeFrom = timeFrom; }
    public java.time.LocalTime getTimeTo() { return timeTo; }
    public void setTimeTo(java.time.LocalTime timeTo) { this.timeTo = timeTo; }
    public BigDecimal getPercentOff() { return percentOff; }
    public void setPercentOff(BigDecimal percentOff) { this.percentOff = percentOff; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}

