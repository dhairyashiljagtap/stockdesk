package dev.stockdesk;

import static org.junit.jupiter.api.Assertions.*;
import java.math.BigDecimal;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(properties="spring.datasource.url=jdbc:h2:mem:tests")
@ActiveProfiles("test")
class InventoryTest {
    @Autowired InventoryService service;
    @Autowired Products products;

    Product create(String sku, int quantity) {
        return products.save(new Product(sku, "Test", new BigDecimal("19.95"), quantity, 1));
    }

    @Test
    void cancellationRestoresStockOnlyOnce() {
        long id = create("TEST1", 5).id;
        Sale sale = service.place(id, "Buyer", 3);
        assertEquals(new BigDecimal("59.85"), sale.total);
        assertEquals(2, products.findById(id).orElseThrow().stock);
        service.cancel(sale.id);
        assertThrows(IllegalArgumentException.class, () -> service.cancel(sale.id));
        assertEquals(5, products.findById(id).orElseThrow().stock);
    }

    @Test
    void onlyOneCustomerGetsTheLastUnit() throws Exception {
        long id = create("TEST2", 1).id;
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> buy = () -> {
            start.await();
            try {
                service.place(id, "Buyer", 1);
                return 1;
            } catch (IllegalArgumentException soldOut) {
                return 0;
            }
        };
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(buy);
            var second = pool.submit(buy);
            start.countDown();
            assertEquals(1, first.get() + second.get());
        }
        assertEquals(0, products.findById(id).orElseThrow().stock);
    }
}
