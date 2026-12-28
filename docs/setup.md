# StockDesk v2 setup

Single-store inventory and order management. Java 21, Maven, Spring Boot, Spring Security, JPA, MySQL 8, HTML/CSS and vanilla JS. The only external UI asset is Bootstrap Icons. Sales charts are rendered locally. The application supports one product per order, INR and a manager plus employee accounts.

## Start on Windows

1. For a source checkout, run `mvn clean verify` and use `target/stockdesk-1.0.0.jar` wherever this guide mentions `StockDesk.jar`. For the prebuilt ZIP, extract it to a new folder. Keep your old project and branch. Stop the old server on port 8080. Check that java -version shows Java 21.
2. To preview without touching MySQL, open a terminal in the extracted folder and run the command below. Sign in as manager with demo-stock-21 at http://localhost:8080. Data is temporary. Keep demo mode on localhost. Stop with Ctrl+C before switching to MySQL.

       java -jar StockDesk.jar

3. For persistent data, start the local MySQL service. Before the first run, use Workbench > Server > Data Export, select stockdesk, choose Dump Structure and Data, export to a self-contained file and check the backup. Prefer testing on a restored copy. The mysql profile uses Hibernate update and may add columns, constraints and tables. It does not seed demo data. Resolve duplicate category names before upgrading.
4. If you already have the stockdesk database and stockdesk@localhost user, reuse them. Rotate any exposed password under Workbench > Administration > Users and Privileges, and update the DB_PASSWORD variable in your old Eclipse configuration. For a fresh database only, run the following as a database administrator with a unique password in place of the placeholder.

       CREATE DATABASE stockdesk CHARACTER SET utf8mb4;
       CREATE USER 'stockdesk'@'localhost' IDENTIFIED BY '<replace-with-random-password>';
       GRANT SELECT,INSERT,UPDATE,DELETE,CREATE,ALTER,INDEX,REFERENCES ON stockdesk.* TO 'stockdesk'@'localhost';

5. Double-click Start-MySQL.cmd. Enter the stockdesk database password, then choose a separate strong manager password (at least 12 characters, at most 72 UTF-8 bytes). The manager password is supplied at every startup. It is not saved by the launcher. Wait for Started StockDesk, then open http://localhost:8080 and log in as manager with the second password. Ctrl+C stops the server. A new database starts empty. Create a category before adding products.
6. For older records, use Products > Edit > Category > Save. Stock changes only via restock, sale or cancellation. Do not re-enter previous orders. Verify quantities with the backup. If a migration fails, stop and review the log before using the store.

## Develop

Import this folder as an Existing Maven Project in a separate Eclipse workspace. Select Java 21. Run dev.stockdesk.StockDesk with SPRING_PROFILES_ACTIVE=mysql, DB_PASSWORD and APP_PASSWORD in Run Configurations > Environment. Optional DB_USER defaults to stockdesk. DB_URL defaults to jdbc:mysql://localhost:3306/stockdesk. Use only one server at a time. For a different local schema, supply the full DB_URL in Eclipse.

Run mvn clean verify after changes. The launcher prefers target/stockdesk-1.0.0.jar if present. The ZIP includes a prebuilt StockDesk.jar. The Git source tree excludes binaries. Never commit credentials, database dumps or launch configurations.

## Operations

Use Categories and Suppliers to organize products. Inventory shows stock at or below the alert threshold. Register customers or type a customer name at checkout. Orders retain names and amounts at purchase time. Advancing an order moves it from Active through Processing and Shipped to Delivered. Cancelling before delivery returns units once. Order value and reports exclude cancellations. New orders snapshot category names. Older orders fall back to the product's current category. Reports use browser-local dates. Refresh after other users make changes.

Employees can change business records and handle orders. Only manager can delete directory or product records and add or disable employees. Preferences (display name and invoice heading) are per browser and username. Print invoices through the browser including Save as PDF. These are simple sales receipts. No GST calculation, payment gateway or shipping integration is included.

## Docker deployment

Use a managed MySQL database with TLS, backups and a private network. Test against a copy first. Run docker build -t stockdesk . in the folder. Deploy behind an HTTPS reverse proxy that overwrites forwarded headers. The Docker image binds to all interfaces with secure cookies, port 8080 by default, and the mysql profile. Configure PORT if required. Provide DB_URL (jdbc:mysql://HOST:3306/stockdesk?sslMode=VERIFY_IDENTITY), DB_USER, DB_PASSWORD and APP_PASSWORD using the hosting provider's environment/secret settings. Trust the provider's CA in Java if needed. Do not use localhost for a separate database server. GET /health is a liveness check. Test login, creation, stock, cancellation and persistence after restart before sharing the URL. Use one instance for in-memory login sessions. Before public production, add login rate limits, monitoring and managed migrations in place of automatic schema updates.
