package dev.stockdesk;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.*;

interface Sales extends JpaRepository<Sale, Long> {
    boolean existsByProductId(Long productId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Sale> findLockedById(Long id);
}
