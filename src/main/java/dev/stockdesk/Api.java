package dev.stockdesk;

import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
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

    private final CategoryRepository categories;
    private final Contacts contacts;

    Api(InventoryService inventory, Products products, Sales sales,
        CategoryRepository categories, Contacts contacts) {
        this.categories = categories;
        this.contacts = contacts;
        this.inventory = inventory;
        this.products = products;
        this.sales = sales;
    }

    record Item(@NotBlank @Pattern(regexp="[a-zA-Z0-9_-]{1,24}") String sku,
                @NotBlank @Size(max=80) String name,
                @NotNull @Positive @Digits(integer=10, fraction=2) BigDecimal price,
                @Min(0) @Max(1000000) int stock, @Min(0) @Max(1000000) int threshold, @NotNull @Positive Long categoryId, @Positive Long supplierId) {}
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
    @Transactional
    Product create(@Valid @RequestBody Item item) {
        Product p = new Product();
        p.stock = item.stock();
        return save(p,item);
    }

    private Product save(Product p, Item item) {
        p.category = categories.findById(item.categoryId()).orElseThrow();
        p.supplier = item.supplierId() == null ? null : contacts.findById(item.supplierId())
            .filter(c -> "suppliers".equals(c.kind)).orElseThrow();
        p.name = item.name().trim();
        p.sku = item.sku().toUpperCase(Locale.ROOT);
        p.threshold = item.threshold();
        p.price = item.price();
        return products.save(p);
    }

    @PutMapping("/products/{id}")
    @Transactional
    Product update(@PathVariable long id, @Valid @RequestBody Item item) {
        // Never overwrite stock with a stale quantity from a product edit.
        return save(products.findLockedById(id).orElseThrow(), item);
    }

    @DeleteMapping("/products/{id}")
    @Transactional
    void delete(@PathVariable long id) {
        Product p = products.findLockedById(id).orElseThrow();
        if (sales.existsByProductId(id))
            throw new IllegalArgumentException("Keep this product for its order history.");
        products.delete(p);
    }

    @GetMapping("/me")
    Map<String,Object> me(org.springframework.security.core.Authentication auth) {
        return Map.of("username",auth.getName(),"admin",auth.getAuthorities().stream()
            .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN")));
    }

    @PostMapping("/orders/{id}/advance")
    @Transactional
    void advance(@PathVariable long id) {
        Sale s = sales.findLockedById(id).orElseThrow();
        if (s.cancelled) throw new IllegalArgumentException("Cancelled order.");
        s.stage = switch (s.stage == null ? "Active" : s.stage) {
            case "Active" -> "Processing";
            case "Processing" -> "Shipped";
            case "Shipped" -> "Delivered";
            default -> throw new IllegalArgumentException("Already delivered.");
        };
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

}
