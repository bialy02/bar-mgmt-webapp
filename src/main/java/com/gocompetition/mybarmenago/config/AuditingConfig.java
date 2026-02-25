package com.gocompetition.mybarmenago.config;

import com.gocompetition.mybarmenago.model.entity.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.relational.core.mapping.event.BeforeConvertCallback;

import java.time.OffsetDateTime;

/**
 * Automatycznie ustawia created_at i updated_at przed każdym zapisem do bazy.
 * Zastępuje konieczność ręcznego ustawiania timestampów w kontrolerach.
 */
@Configuration
public class AuditingConfig {

    @Bean
    public BeforeConvertCallback<BarTable> barTableAudit() {
        return entity -> {
            OffsetDateTime now = OffsetDateTime.now();
            if (entity.getCreatedAt() == null) entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            return entity;
        };
    }

    @Bean
    public BeforeConvertCallback<BarOrder> barOrderAudit() {
        return entity -> {
            OffsetDateTime now = OffsetDateTime.now();
            if (entity.getCreatedAt() == null) entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            return entity;
        };
    }

    @Bean
    public BeforeConvertCallback<MenuItem> menuItemAudit() {
        return entity -> {
            OffsetDateTime now = OffsetDateTime.now();
            if (entity.getCreatedAt() == null) entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            return entity;
        };
    }

    @Bean
    public BeforeConvertCallback<Reservation> reservationAudit() {
        return entity -> {
            OffsetDateTime now = OffsetDateTime.now();
            if (entity.getCreatedAt() == null) entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            return entity;
        };
    }

    @Bean
    public BeforeConvertCallback<InventoryItem> inventoryItemAudit() {
        return entity -> {
            OffsetDateTime now = OffsetDateTime.now();
            if (entity.getCreatedAt() == null) entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            return entity;
        };
    }

    @Bean
    public BeforeConvertCallback<AppUser> appUserAudit() {
        return entity -> {
            OffsetDateTime now = OffsetDateTime.now();
            if (entity.getCreatedAt() == null) entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            return entity;
        };
    }
}

