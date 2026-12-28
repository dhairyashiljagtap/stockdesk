package dev.stockdesk;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
public class Sale {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name="product_id")
    public Long productId;
    @ManyToOne(fetch=FetchType.LAZY)
    @JoinColumn(name="product_id", insertable=false, updatable=false)
    private Product product;
    public String item;
    public String customer;
    public String categoryName;
    public String stage;
    public int quantity;
    @Column(precision=20, scale=2)
    public BigDecimal total;
    public Instant placedAt;
    public boolean cancelled;

    protected Sale() {}

    Sale(Product p, String customer, int quantity) {
        productId = p.id;
        item = p.name;
        categoryName = p.category == null ? "Uncategorized" : p.category.name;
        stage = "Active";
        this.customer = customer;
        this.quantity = quantity;
        total = p.price.multiply(BigDecimal.valueOf(quantity));
        placedAt = Instant.now();
    }
}
