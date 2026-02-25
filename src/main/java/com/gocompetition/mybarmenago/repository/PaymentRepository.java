package com.gocompetition.mybarmenago.repository;

import com.gocompetition.mybarmenago.model.entity.Payment;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PaymentRepository extends CrudRepository<Payment, UUID> {
    List<Payment> findByOrderId(UUID orderId);
}

