package dev.stockdesk;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class InventoryService {
    private final Products products;
    private final Sales sales;

    InventoryService(Products products, Sales sales) {
        this.products = products;
        this.sales = sales;
    }

    private Product lock(long id) {
        return products.findLockedById(id)
            .orElseThrow(() -> new IllegalArgumentException("Product not found."));
    }

    void restock(long id, int quantity) {
        lock(id).adjust(quantity);
    }

    Sale place(long id, String customer, int quantity) {
        // Hold the row lock until both the stock change and order commit.
        Product product = lock(id);
        if (quantity > product.stock) {
            throw new IllegalArgumentException("Only " + product.stock + " units available.");
        }
        product.adjust(-quantity);
        return sales.save(new Sale(product, customer, quantity));
    }

    void cancel(long id) {
        Sale order = sales.findLockedById(id)
            .orElseThrow(() -> new IllegalArgumentException("Order not found."));
        if (order.cancelled) throw new IllegalArgumentException("Already cancelled.");
        if ("Delivered".equals(order.stage)) throw new IllegalArgumentException("Delivered orders cannot be cancelled.");
        lock(order.productId).adjust(order.quantity);
        order.cancelled = true;
    }
}
