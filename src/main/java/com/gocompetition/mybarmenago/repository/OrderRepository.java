package com.gocompetition.mybarmenago.repository;

import com.gocompetition.mybarmenago.model.entity.BarOrder;
import org.springframework.data.jdbc.repository.query.Query;
import org.springframework.data.repository.CrudRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends CrudRepository<BarOrder, UUID> {

    List<BarOrder> findByTableId(UUID tableId);

    @Query("SELECT * FROM bar_order WHERE table_id = :tableId AND status != :status LIMIT 1")
    Optional<BarOrder> findFirstByTableIdAndStatusNot(@Param("tableId") UUID tableId,
                                                       @Param("status") String status);

    @Query("SELECT * FROM bar_order WHERE table_id = :tableId AND status NOT IN ('PAID', 'CANCELLED') LIMIT 1")
    Optional<BarOrder> findActiveByTableId(@Param("tableId") UUID tableId);

    @Query("SELECT * FROM bar_order WHERE table_id = :tableId AND status = :status")
    List<BarOrder> findByTableIdAndStatusStr(@Param("tableId") UUID tableId,
                                              @Param("status") String status);
}

