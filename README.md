# StockDesk

Full Stack Inventory and Order Management System using Java, Spring Boot, MySQL and JavaScript.

A single-store dashboard for tracking stock and single-product orders. A manager can search by SKU, receive stock, flag items at or below their reorder threshold and cancel orders. The dashboard sums the value of non-cancelled orders in INR. It does not process payments.

## First run on Windows

Install a Java 21 JDK, Maven 3.9 and Git. Clone the repository with `git clone https://github.com/dhairyashiljagtap/stockdesk.git` or extract the source ZIP. Open the folder containing pom.xml in VS Code and choose Terminal → New Terminal (PowerShell). In Eclipse use File → Import → Maven → Existing Maven Projects and select the same folder.

```powershell
java -version
mvn -version
mvn clean test
mvn spring-boot:run
```

Both version checks should show Java 21. If Maven is missing, add its bin folder to Path and reopen the terminal. The first build downloads dependencies. Open http://localhost:8080 in Chrome and sign in with **manager** and **demo-stock-21**. Spring serves the frontend directly. Do not use Live Server. Stop with Ctrl+C. Demo data resets each restart.

### Try this two-minute demo

1. Search for CB-02. The cable starts with three units.
2. Open New order, select USB-C cable, enter a sample customer and request four. Verify rejection.
3. Change the quantity to two and submit. The order value becomes ₹698 and stock drops to one.
4. Cancel the order. Check that the stock returns to three and active order value returns to zero.
5. Restock three more cables. Six is above the threshold of five, so the alert disappears.

## Keep data with MySQL

Install MySQL Server 8.4 and Workbench. Workbench is a client, so the server must also be running. Stop the demo. In Workbench, connect as an administrator and run once on a new local database. Replace the placeholder with a unique password.

```sql
CREATE DATABASE stockdesk CHARACTER SET utf8mb4;
CREATE USER 'stockdesk'@'localhost' IDENTIFIED BY 'REPLACE_WITH_A_NEW_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON stockdesk.* TO 'stockdesk'@'localhost';
```

In the same PowerShell window where you will start the app, enter the new database password and a separate manager password at the prompts.

```powershell
$env:DB_PASSWORD = (Get-Credential -UserName stockdesk -Message "MySQL password").GetNetworkCredential().Password
$env:APP_PASSWORD = (Get-Credential -UserName manager -Message "App password").GetNetworkCredential().Password
$env:SPRING_PROFILES_ACTIVE = "mysql"
mvn spring-boot:run
```

Sign in as manager using the new app password. MySQL starts empty. Add a product, restart with the same settings and check that it remains. In Workbench try:

```sql
SELECT p.sku, p.name, p.stock, s.customer, s.quantity, s.total, s.cancelled
FROM stockdesk.product p LEFT JOIN stockdesk.sale s ON p.id = s.product_id;
```

Close PowerShell to clear the session variables. Use a fresh terminal for demo mode. Never commit credentials. This local learning app binds to loopback and uses one in-memory manager account. Before public hosting, update dependencies, use HTTPS, persistent accounts with hashed passwords, managed secrets and versioned schema migrations.

## How to rebuild it yourself

Start in a separate folder at start.spring.io with Java 21, Maven and Spring Boot 3.5.x. Select Spring Web, Data JPA, Validation, Security, MySQL Driver and H2. Compare with pom.xml. Use package dev.stockdesk. Rebuild one feature per commit.

1. Start with StockDesk.java and application.properties. Run an empty Spring Boot app before adding the demo bean.
2. Add Product and Products. An entity maps to a table and a repository loads and saves rows. Add the demo bean and GET /api/products. Sign in through the browser to inspect JSON.
3. Build index.html and style.css in src/main/resources/static. In app.js use fetch to request products and render rows. Search filters the loaded rows locally.
4. Implement GET /api/csrf and pass its token in the X-CSRF-TOKEN header on writes. Add POST /api/products and POST /api/products/{id}/restock. Test duplicate SKUs.
5. Map Sale and Sales. Each product can have many sales. Trace POST /api/orders from the form to Api.java to InventoryService.place. The server calculates the total from the stored price. A transaction commits the order and stock change together. A write lock makes competing purchases wait for each other.
6. Add GET /api/orders and POST /api/orders/{id}/cancel. Lock the sale before checking its cancelled flag to prevent returning units twice. Run InventoryTest and explain both tests in your own words.
7. Switch to MySQL. Add your own feature, such as a low-stock-only filter. Test it with zero stock and exactly the threshold. Add your own screenshots to this README.

## Automated tests

GitHub Actions runs `mvn -B verify` on pushes and pull requests using Java 21 and H2. The tests cover concurrent purchases of the final unit and cancellation without duplicate stock returns.
