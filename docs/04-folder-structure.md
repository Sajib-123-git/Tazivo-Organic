# 4. Scalable Project Folder Structure

To satisfy **Rule 9** ("Keep frontend, backend and database code separate") and keep the codebase modular, beginner-friendly, and scalable across all 10 phases, the repository is structured into four isolated top-level folders (`docs/`, `database/`, `backend/`, `frontend/`).

## 4.1 Complete Proposed Directory Tree

```text
Tazivo-Organic/
├── Master-prompt.md                 # Permanent engineering rules and 10-phase roadmap
├── .gitignore                       # Ignores node_modules, .env, build artifacts, Oracle data
├── docker-compose.yml               # Oracle Database Free 26ai container & persistent volume
│
├── docs/                            # All Phase 1–10 architecture, SRS, diagrams & guides
│   ├── README.md
│   ├── 01-project-analysis-and-srs.md
│   ├── 02-system-architecture.md
│   ├── 03-diagrams.md
│   ├── 04-folder-structure.md
│   ├── 05-development-roadmap.md
│   └── 06-technical-decisions.md
│
├── database/                        # Pure Oracle SQL & PL/SQL artifacts (Phase 2 & Phase 8)
│   ├── README.md                    # Container setup, connection string & SQL execution guide
│   ├── erd/                         # Entity-Relationship Diagram docs & exported diagrams
│   ├── init/                        # Bootstrap scripts run on container/schema init
│   │   └── 01_create_app_user.sql   # Creates TAZIVO_APP schema user & grants privileges
│   ├── schema/                      # DDL scripts ordered by dependency
│   │   ├── 01_users_and_profiles.sql
│   │   ├── 02_categories_and_products.sql
│   │   ├── 03_cart_and_orders.sql
│   │   ├── 04_payments_and_tracking.sql
│   │   └── 05_reviews_and_inventory_logs.sql
│   ├── plsql/                       # Phase 8 advanced Oracle objects
│   │   ├── 01_triggers.sql          # Audit & stock-change logging triggers
│   │   ├── 02_functions.sql         # Rating & revenue helper functions
│   │   ├── 03_procedures.sql        # Atomic checkout, stock restock & report procedures
│   │   └── 04_views.sql             # Sales, farmer revenue & inventory health views
│   └── seeds/                       # Idempotent seed data for Admin, categories & sample items
│       └── 01_seed_data.sql
│
├── backend/                         # Node.js + Express REST API (Phases 3–4, 6–8)
│   ├── package.json
│   ├── .env.example                 # Safe template for PORT, JWT_SECRET, DB_* variables
│   ├── src/
│   │   ├── server.js                # Entry point: init Oracle pool, start HTTP server, graceful shutdown
│   │   ├── app.js                   # Express app wiring: middleware, routes, error handler
│   │   ├── config/
│   │   │   ├── env.js               # Centralized, validated environment variable loader
│   │   │   └── db.js                # node-oracledb Thin Mode pool manager & query helper
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js    # JWT verification (req.user)
│   │   │   ├── roleMiddleware.js    # RBAC role guard (CUSTOMER, FARMER, ADMIN)
│   │   │   ├── validateMiddleware.js# Request payload validation
│   │   │   └── errorMiddleware.js   # Centralized error-to-JSON handler
│   │   ├── routes/                  # Feature-grouped Express routers
│   │   │   ├── auth.routes.js
│   │   │   ├── category.routes.js
│   │   │   ├── product.routes.js
│   │   │   ├── cart.routes.js
│   │   │   ├── order.routes.js
│   │   │   ├── payment.routes.js
│   │   │   ├── review.routes.js
│   │   │   ├── farmer.routes.js
│   │   │   └── admin.routes.js
│   │   ├── controllers/             # Thin HTTP adapters calling services
│   │   ├── services/                # Business logic & multi-step transaction orchestration
│   │   ├── repositories/            # Parameterized Oracle SQL & PL/SQL execution modules
│   │   └── utils/                   # Password hashing, JWT helpers, custom AppError classes
│   └── tests/                       # API & integration tests (Phase 9)
│
└── frontend/                        # React.js + Vite SPA (Phases 5–7)
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── .env.example                 # VITE_API_BASE_URL
    └── src/
        ├── main.jsx                 # React root mount
        ├── App.jsx                  # Top-level router & context providers
        ├── assets/                  # Images, icons, brand assets
        ├── styles/                  # Global CSS / design tokens
        ├── context/
        │   ├── AuthContext.jsx      # User session, JWT persistence, role helpers
        │   └── CartContext.jsx      # Cart state synced with backend API
        ├── services/                # Modular API client functions per domain
        │   ├── apiClient.js         # Fetch/Axios wrapper attaching Bearer token
        │   ├── authService.js
        │   ├── productService.js
        │   ├── cartService.js
        │   ├── orderService.js
        │   ├── farmerService.js
        │   └── adminService.js
        ├── components/              # Reusable UI components
        │   ├── common/              # Navbar, Footer, Loader, Alert, ProtectedRoute
        │   ├── shop/                # ProductCard, FilterSidebar, RatingStars
        │   └── dashboard/           # StatCard, DataTable, StatusBadge
        ├── pages/                   # Route-level pages grouped by user role
        │   ├── public/              # HomePage, ShopPage, ProductDetailPage, LoginPage, RegisterPage
        │   ├── customer/            # CartPage, CheckoutPage, OrdersPage, OrderTrackingPage
        │   ├── farmer/              # FarmerDashboardPage, FarmerProductsPage, FarmerOrdersPage
        │   └── admin/               # AdminDashboardPage, ApprovalsPage, CategoriesPage, ReportsPage
        └── utils/                   # Currency formatting, date formatting, role guards
```

---

## 4.2 Design Rationale for This Structure

1. **Feature-Aligned Layering in `backend/src/`:** Instead of dumping SQL inside route files, separating `routes → controllers → services → repositories` ensures database queries are isolated in `repositories/`, business transactions live in `services/`, and unit/integration testing stays straightforward.
2. **Independent `database/` Directory:** Keeping DDL, PL/SQL, and seed files in `database/` rather than buried inside `backend/` makes Oracle schema versioning, Docker initialization, and university viva demonstrations (showing SQL/PL-SQL scripts directly) clean and transparent.
3. **Role-Grouped `frontend/src/pages/`:** Grouping pages under `public/`, `customer/`, `farmer/`, and `admin/` mirrors the RBAC model and prevents route sprawl as dashboards grow in Phase 7.
4. **Environment Isolation:** Both `backend/.env.example` and `frontend/.env.example` document required variables without exposing real credentials in Git.
