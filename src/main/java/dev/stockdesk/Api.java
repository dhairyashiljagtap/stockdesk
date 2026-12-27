package dev.stockdesk;

import java.math.BigDecimal;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class Api {
    private final InventoryService inventory;
    private final Products products;
    private final Sales sales;

    Api(InventoryService inventory, Products products, Sales sales) {
        this.inventory = inventory;
        this.products = products;
        this.sales = sales;
    }

    record Item(@NotBlank @Pattern(regexp="[a-zA-Z0-9_-]{1,24}") String sku,
                @NotBlank @Size(max=80) String name,
                @NotNull @Positive @Digits(integer=10, fraction=2) BigDecimal price,
                @Min(0) @Max(1000000) int stock, @Min(0) @Max(1000000) int threshold) {}
    record Order(@Positive long productId, @NotBlank @Size(max=80) String customer,
                 @Positive @Max(1000000) int quantity) {}
    record Delivery(@Positive @Max(1000000) int quantity) {}

    @GetMapping("/csrf")
    Map<String,String> token(CsrfToken csrf) {
        return Map.of("token", csrf.getToken());
    }

    @GetMapping("/products")
    List<Product> products() {
        return products.findAll(Sort.by("name"));
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    Product create(@Valid @RequestBody Item item) {
        return products.save(new Product(item.sku.toUpperCase(Locale.ROOT), item.name.trim(),
            item.price, item.stock, item.threshold));
    }

    @PostMapping("/products/{id}/restock")
    void restock(@PathVariable long id, @Valid @RequestBody Delivery delivery) {
        inventory.restock(id, delivery.quantity);
    }

    @GetMapping("/orders")
    List<Sale> orders() {
        return sales.findAll(Sort.by("id").descending());
    }

    @PostMapping("/orders")
    @ResponseStatus(HttpStatus.CREATED)
    Sale order(@Valid @RequestBody Order request) {
        return inventory.place(request.productId, request.customer.trim(), request.quantity);
    }

    @PostMapping("/orders/{id}/cancel")
    void cancel(@PathVariable long id) {
        inventory.cancel(id);
    }

    @ExceptionHandler({IllegalArgumentException.class, DataIntegrityViolationException.class, ArithmeticException.class})
    @ResponseStatus(HttpStatus.CONFLICT)
    Map<String,String> conflict(Exception error) {
        String message = error instanceof IllegalArgumentException ? error.getMessage()
            : "Check for duplicate SKU or excessive quantity.";
        return Map.of("message", message);
    }
}
