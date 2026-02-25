package com.gocompetition.mybarmenago.repository;

import com.gocompetition.mybarmenago.model.entity.BarOrderItem;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface OrderItemRepository extends CrudRepository<BarOrderItem, UUID> {
    List<BarOrderItem> findByOrderId(UUID orderId);
}

