package com.gocompetition.mybarmenago.config;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

@Component
public class DataSourceHealthCheck {

    private final DataSource dataSource;

    public DataSourceHealthCheck(DataSource dataSource) {
        this.dataSource = dataSource;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void check() {
        try (Connection c = dataSource.getConnection()) {
            boolean valid = c.isValid(2);
            System.out.println("DataSource connection valid: " + valid);
        } catch (SQLException e) {
            System.err.println("DataSource connection failed: " + e.getMessage());

        }
    }
}

