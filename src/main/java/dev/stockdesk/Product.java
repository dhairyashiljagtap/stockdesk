package dev.stockdesk;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
public class Product {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(unique = true, nullable = false)
    public String sku;
    public String name;
    @Column(precision = 12, scale = 2)
    public BigDecimal price;
    public int stock;
    public int threshold;
    @ManyToOne @JoinColumn(name="category_id")
    public Category category;
    @ManyToOne @JoinColumn(name="supplier_id")
    public Contact supplier;

    void adjust(int units) { stock = Math.addExact(stock, units); }
    protected Product() {}

    Product(String sku, String name, BigDecimal price, int stock, int threshold) {
        this.sku = sku;
        this.name = name;
        this.price = price;
        this.stock = stock;
        this.threshold = threshold;
    }
}
