# StockDesk

StockDesk helps a small store track inventory, fulfil orders and review sales. Staff can see which products need restocking, record a sale and print a receipt. The manager controls employee access and can export sales as CSV.

[Live sign-in](https://stockdesk-h5ki.onrender.com/) · [Mobile preview](docs/mobile.png) · [Setup and deployment](docs/setup.md)

The hosted app requires an account. To explore all features without production credentials, run the local demo below.

![StockDesk dashboard showing monthly sales, category totals, recent orders and low stock](docs/dashboard.png)

*Desktop and mobile previews use fictional 2026 sales data.*

## Try the local demo

With Java 21, Maven and repository access, run these commands.

```bash
git clone --branch stockdesk-v2 https://github.com/dhairyashiljagtap/stockdesk.git
cd stockdesk
mvn spring-boot:run
```

Open [localhost:8080](http://localhost:8080). With the default local configuration, sign in as `manager` with `demo-stock-21`. H2 starts with five products and resets when the app stops. Keep this demo on localhost.

**Try a stock check.** Find the USB-C cable with three units in stock. Place an order for two, check that one remains, then cancel the order. The inventory should return to three and the cancelled order should remain in history.

## How StockDesk handles orders

- **Concurrent purchases.** The service locks the product row while checking stock, deducting units and saving the order in one transaction. Two customers cannot both buy the last unit.
- **Cancellations.** Orders move from Active through Processing and Shipped to Delivered. Cancelling an eligible order locks the sale and restores stock once. Delivered orders cannot be cancelled.
- **Sales history.** New orders record the item name, category and total at purchase time. Reports exclude cancelled orders and support date filtering and CSV export.
- **Permissions.** Employees manage inventory and orders. Only the manager can delete records or manage employee access. Spring Security enforces permissions on the server and protects writes with CSRF tokens.

## Implementation

| Area | Technology and source |
| --- | --- |
| Backend | Java 21, Spring Boot, [REST controllers](src/main/java/dev/stockdesk/Api.java) and [inventory transactions](src/main/java/dev/stockdesk/InventoryService.java) |
| Storage | Spring Data JPA and Hibernate with MySQL locally or TiDB Cloud in MySQL-compatible mode |
| Authentication | [Spring Security](src/main/java/dev/stockdesk/Security.java), session cookies and BCrypt |
| Interface | [HTML, CSS and JavaScript](src/main/resources/static), SVG charts and Bootstrap Icons |
| Delivery | [GitHub Actions](.github/workflows/tests.yml), [Docker](Dockerfile) and Render |

## Verification

Run `mvn clean verify` to build the application and run the [inventory tests](src/test/java/dev/stockdesk/InventoryTest.java). They check competing requests for the last unit and repeated cancellations. The deployed service exposes a liveness endpoint at `/health`.

## Scope

StockDesk supports a single store, INR and one product per order. Receipts can be printed or saved as PDF from the browser. Payments, GST calculations and carrier integration are outside the current scope.
