# Tazivo Organic — Farm-to-Consumer Organic Grocery E-commerce Management System

A full-stack university final-year project connecting verified organic farmers directly with consumers, built with **React.js + Vite**, **Node.js + Express.js**, and **Oracle Database Free 26ai** (`node-oracledb` Thin Mode) inside **Docker Desktop**.

---

## Key Features

- **Role-Based Platform (`CUSTOMER`, `FARMER`, `ADMIN`):** Secure registration, `bcryptjs` password hashing, JWT authentication with expiration & server-side logout revocation, and strict ownership guards.
- **Customer Storefront & E-Commerce Flow:** Responsive Home, Shop (search, category & price filters), Product Details with verified buyer reviews, Categories, About Us (live verified farms), persistent Cart Drawer & Cart Page, Checkout (`COD` & `ONLINE_SANDBOX`) with duplicate-submission `X-Idempotency-Key` protection, Order History, 5-step Order Tracking, Order Cancellation, and Support Complaints.
- **Farmer Dashboard (`/farmer/dashboard`):** Farm profile management, Product Add/Edit/Delete (safe soft-deactivation when ordered), real multipart image upload, stock restocking & audit logs, approval tracking, incoming order preparation (`CONFIRMED` / `PACKED`), sales history, and Oracle revenue KPIs.
- **Admin Console & Oracle Analytics (`/admin/dashboard`, `/admin/analytics`):** Customer/User management, Farmer & Product approval queues, Category CRUD, Order/Inventory/Payment/Delivery/Complaint management, plus live Oracle PL/SQL monthly sales, `GROUP BY` + `HAVING` farmer performance, ranked top-selling products, low-stock shortage reports, and trigger-driven audit history.
- **Oracle 26ai Relational & PL/SQL Core:** 19 normalized tables, 6 stored procedures, 7 functions, 14 triggers, 8 reporting views, row-level `FOR UPDATE` locking, and `CHECK (QUANTITY_AVAILABLE >= 0)` negative-stock prevention.

---

## Project Structure

```text
Tazivo-Organic/
├── docker-compose.yml     # Oracle Database Free 26ai container + persistent volume
├── database/              # Oracle DDL (19 tables), PL/SQL, triggers, views, seeds, queries, tests
├── backend/               # Node.js + Express REST API (node-oracledb Thin Mode)
├── frontend/              # React.js + Vite responsive SPA
└── docs/                  # Complete SRS, architecture, diagrams, QA report, final report & viva guides
```

---

## Quick Start

1. Follow [docs/13-installation-and-execution-guide.md](./docs/13-installation-and-execution-guide.md) to configure `.env` files, start `tazivo-oracle-26ai`, and run `database/` initialization scripts.
2. Start Backend & Frontend:
   ```powershell
   # Terminal 1
   cd backend; npm.cmd install; npm.cmd test; npm.cmd run dev

   # Terminal 2
   cd frontend; npm.cmd install; npm.cmd run dev
   ```
3. Open `http://localhost:5173`.

---

## Academic & Technical Documentation

- [Documentation Index](./docs/README.md)
- [Final Year Project Report (19 Sections)](./docs/09-final-project-report.md)
- [Presentation Slides Outline](./docs/10-presentation-slides.md)
- [Viva Questions & Answers](./docs/11-viva-qa-guide.md)
- [Oracle SQL & PL/SQL Demo Guide](./docs/12-database-sql-demo-guide.md)
- [Phase 9 QA & Integration Test Report](./docs/08-qa-test-report.md)
- [API Documentation](./docs/api-documentation.md)
