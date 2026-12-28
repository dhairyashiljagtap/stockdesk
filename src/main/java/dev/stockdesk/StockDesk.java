package dev.stockdesk;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.*;

@SpringBootApplication
public class StockDesk {
    @RestController
    static class Health {
        @GetMapping("/health")
        java.util.Map<String,String> check() { return java.util.Map.of("status","UP"); }
    }

    public static void main(String[] args) {
        SpringApplication.run(StockDesk.class, args);
    }

    @Bean
    @Profile("!mysql")
    CommandLineRunner demo(Products products, CategoryRepository categories) {
        return args -> {
            Category group = new Category();
            group.name = "Accessories";
            categories.save(group);
            List<Product> items = List.of(
            new Product("KB-01", "Mechanical keyboard", new BigDecimal("2499"), 12, 4),
            new Product("CB-02", "USB-C cable", new BigDecimal("349"), 3, 5),
            new Product("MS-03", "Wireless mouse", new BigDecimal("799"), 18, 6),
            new Product("ST-04", "Laptop stand", new BigDecimal("1299"), 0, 2),
            new Product("HB-05", "USB hub", new BigDecimal("899"), 9, 3)
            );
            items.forEach(p -> p.category = group);
            products.saveAll(items);
        };
    }
}
