# 3. System Diagrams (Use Case, DFD & Activity Diagrams)

All diagrams below use Mermaid syntax for version-controlled, reviewable documentation inside `docs/`.

---

## 3.1 Use Case Diagram

### Actors
- **Guest:** Unauthenticated visitor browsing approved products and categories.
- **Customer:** Registered buyer managing cart, placing orders, paying, tracking delivery, and reviewing delivered items.
- **Farmer / Supplier:** Registered producer submitting organic products, managing own stock, and updating order preparation status.
- **Admin:** System moderator approving farmers/products, managing categories/users, updating delivery statuses, and viewing analytics reports.

```mermaid
flowchart LR
    Guest(["Guest"])
    Customer(["Customer"])
    Farmer(["Farmer / Supplier"])
    Admin(["Admin"])

    subgraph System["Tazivo Organic E-Commerce System"]
        UC1["Register & Login"]
        UC2["Browse & Search Approved Products"]
        UC3["Manage Shopping Cart"]
        UC4["Checkout & Place Order"]
        UC5["Process Payment (COD / Sandbox)"]
        UC6["Track Delivery Status"]
        UC7["Submit Product Review"]
        UC8["Submit Organic Product Listing"]
        UC9["Manage Own Inventory & Prices"]
        UC10["View Incoming Farmer Orders"]
        UC11["Approve / Reject Farmers & Products"]
        UC12["Manage Categories & User Accounts"]
        UC13["Update Delivery Milestones"]
        UC14["View Sales & Inventory Reports"]
    end

    Guest --> UC1
    Guest --> UC2

    Customer --> UC1
    Customer --> UC2
    Customer --> UC3
    Customer --> UC4
    Customer --> UC5
    Customer --> UC6
    Customer --> UC7

    Farmer --> UC1
    Farmer --> UC8
    Farmer --> UC9
    Farmer --> UC10

    Admin --> UC1
    Admin --> UC11
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
```

---

## 3.2 Data Flow Diagrams (DFD)

### 3.2.1 DFD Level 0 — Context Diagram

Shows how external entities exchange data with the Tazivo Organic system as a single unified process.

```mermaid
flowchart LR
    C["Customer"]
    F["Farmer / Supplier"]
    A["Admin"]
    P(("0.0 Tazivo Organic System"))

    C -- "Registration, Search Filters, Cart & Order Requests, Payment Info, Reviews" --> P
    P -- "Product Catalog, Order Confirmation, Invoices, Tracking Updates" --> C

    F -- "Farmer Profile, Product Submissions, Stock Updates, Dispatch Readiness" --> P
    P -- "Approval Status, Low-Stock Alerts, Order Item Notifications, Revenue Summary" --> F

    A -- "Approval Decisions, Category CRUD, User Status Updates, Delivery Updates" --> P
    P -- "Pending Queues, Platform KPIs, Sales & Inventory Reports" --> A
```

### 3.2.2 DFD Level 1 — Core Functional Processes & Data Stores

Breaks down `0.0 Tazivo Organic System` into primary subsystems and Oracle data stores (`D1`–`D6`).

```mermaid
flowchart TB
    C["Customer"]
    F["Farmer / Supplier"]
    A["Admin"]

    P1(("1.0 Auth & User Management"))
    P2(("2.0 Catalog & Product Approval"))
    P3(("3.0 Cart & Order Checkout"))
    P4(("4.0 Payment & Delivery Tracking"))
    P5(("5.0 Reviews & Analytics Reporting"))

    D1[("D1: USERS & FARMER_PROFILES")]
    D2[("D2: CATEGORIES & PRODUCTS")]
    D3[("D3: CART_ITEMS")]
    D4[("D4: ORDERS & ORDER_ITEMS")]
    D5[("D5: PAYMENTS & DELIVERY_TRACKING")]
    D6[("D6: REVIEWS & INVENTORY_LOGS")]

    C -- "Credentials / Profile" --> P1
    F -- "Farm Credentials" --> P1
    A -- "Verify / Suspend User" --> P1
    P1 <--> D1

    F -- "Submit / Update Product" --> P2
    A -- "Category CRUD & Approve/Reject" --> P2
    C -- "Browse & Filter Query" --> P2
    P2 <--> D2
    P2 -- "Stock Adjustment Log" --> D6

    C -- "Add/Update Cart & Checkout" --> P3
    P3 <--> D3
    P3 -- "Verify Stock & Deduct Qty" --> D2
    P3 -- "Create Order & Items" --> D4
    P3 -- "Log Stock Deduction" --> D6

    C -- "Select Payment Method" --> P4
    A -- "Update Delivery Status" --> P4
    F -- "Mark Packed/Ready" --> P4
    P4 <--> D4
    P4 <--> D5
    P4 -- "Tracking & Payment Status" --> C

    C -- "Submit Product Review" --> P5
    P5 -- "Verify Delivered Purchase" --> D4
    P5 <--> D6
    P5 -- "Read Sales/Stock Views" --> D2
    P5 -- "Read Revenue Data" --> D5
    P5 -- "KPIs & Reports" --> A
    P5 -- "Farmer Sales & Stock Alerts" --> F
```

---

## 3.3 Activity Diagrams

### 3.3.1 Activity Diagram 1: Customer Checkout & Atomic Order Placement

```mermaid
flowchart TD
    Start(["Start: Customer Clicks Checkout"]) --> AuthCheck{"Is Customer Authenticated?"}
    AuthCheck -- "No" --> RedirectLogin["Redirect to Login Page"] --> EndStop(["End"])
    AuthCheck -- "Yes" --> LoadCart["Fetch Persistent Cart Items from Oracle"]
    LoadCart --> CartEmpty{"Is Cart Empty?"}
    CartEmpty -- "Yes" --> ShowEmpty["Show Empty Cart Message"] --> EndStop
    CartEmpty -- "No" --> EnterDetails["Enter/Select Shipping Address & Payment Method"]
    EnterDetails --> SubmitOrder["Submit Order Request to Express API"]
    SubmitOrder --> BeginTx["Begin Oracle Transaction (autoCommit = false)"]
    BeginTx --> CheckStock{"All Items Approved, Active & Stock >= Qty?"}
    CheckStock -- "No" --> RollbackTx["Rollback Transaction"] --> StockErr["Return 409 Insufficient Stock Error"] --> EndStop
    CheckStock -- "Yes" --> InsertOrder["Insert ORDERS & Price-Snapshotted ORDER_ITEMS"]
    InsertOrder --> DeductStock["Decrement PRODUCTS.STOCK_QTY (Trigger Logs INVENTORY_LOGS)"]
    DeductStock --> CreatePay["Insert PAYMENTS Record & Initial DELIVERY_TRACKING (PLACED)"]
    CreatePay --> ClearCart["Delete Customer CART_ITEMS"]
    ClearCart --> CommitTx["Commit Oracle Transaction"]
    CommitTx --> ConfirmUI["Display Order Confirmation & Tracking ID"] --> EndDone(["End"])
```

### 3.3.2 Activity Diagram 2: Farmer Product Submission & Admin Approval Workflow

```mermaid
flowchart TD
    Start(["Start: Farmer Logs Into Dashboard"]) --> Verified{"Is Farmer Account Approved?"}
    Verified -- "No" --> WaitApproval["Display Pending Farmer Verification Notice"] --> EndStop(["End"])
    Verified -- "Yes" --> FillForm["Fill Product Form (Name, Category, Price, Stock, Harvest Info)"]
    FillForm --> ValidateForm{"Input Valid?"}
    ValidateForm -- "No" --> ShowValErr["Show Field Validation Errors"] --> FillForm
    ValidateForm -- "Yes" --> SavePending["Save Product in Oracle with APPROVAL_STATUS = PENDING"]
    SavePending --> NotifyAdmin["Appears in Admin Moderation Queue"]
    NotifyAdmin --> AdminReview["Admin Inspects Product Details & Organic Claims"]
    AdminReview --> Decision{"Admin Decision?"}
    Decision -- "Reject" --> MarkRejected["Set APPROVAL_STATUS = REJECTED + Rejection Note"]
    MarkRejected --> FarmerFix["Farmer Views Reason & Revises Listing"] --> FillForm
    Decision -- "Approve" --> MarkApproved["Set APPROVAL_STATUS = APPROVED & IS_ACTIVE = 1"]
    MarkApproved --> LiveCatalog["Product Visible in Public Storefront"] --> EndDone(["End"])
```

### 3.3.3 Activity Diagram 3: Order Fulfillment, Delivery & Verified Review Flow

```mermaid
flowchart TD
    Start(["Order PLACED in Oracle"]) --> FarmerPrep["Farmer Views Order Item & Prepares Organic Produce"]
    FarmerPrep --> UpdatePacked["Status Updated: CONFIRMED -> PACKED"]
    UpdatePacked --> AdminShip["Admin Dispatches Order: Status -> SHIPPED"]
    AdminShip --> Delivered["Delivery Completed: Status -> DELIVERED"]
    Delivered --> CodCheck{"Was Payment Method COD?"}
    CodCheck -- "Yes" --> MarkPaid["Update PAYMENTS.STATUS = PAID"] --> CanReview
    CodCheck -- "No (Already Paid)" --> CanReview["Customer Eligible to Submit Product Review"]
    CanReview --> SubmitReview["Customer Submits Rating (1-5) & Comment"]
    SubmitReview --> UniqueCheck{"Already Reviewed This Product in Order?"}
    UniqueCheck -- "Yes" --> RejectDup["Reject Duplicate Review"] --> EndFlow(["End"])
    UniqueCheck -- "No" --> SaveReview["Insert REVIEWS & Update Product Average Rating"] --> EndFlow
```
