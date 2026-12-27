package dev.stockdesk;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.*;

@SpringBootApplication
public class StockDesk {
    public static void main(String[] args) {
        SpringApplication.run(StockDesk.class, args);
    }

    @Bean
    @Profile("!mysql")
    CommandLineRunner demo(Products products) {
        return args -> products.saveAll(List.of(
            new Product("KB-01", "Mechanical keyboard", new BigDecimal("2499"), 12, 4),
            new Product("CB-02", "USB-C cable", new BigDecimal("349"), 3, 5),
            new Product("MS-03", "Wireless mouse", new BigDecimal("799"), 18, 6),
            new Product("ST-04", "Laptop stand", new BigDecimal("1299"), 0, 2),
            new Product("HB-05", "USB hub", new BigDecimal("899"), 9, 3)
        ));
    }
}
