package com.gocompetition.mybarmenago.repository;

import com.gocompetition.mybarmenago.model.entity.MenuItem;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface MenuItemRepository extends CrudRepository<MenuItem, UUID> {
}

