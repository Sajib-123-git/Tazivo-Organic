# Tazivo Organic — Backend API Documentation (Phase 3 & Phase 4)

**Base URL:** `http://localhost:5000/api`  
**Database Engine:** Oracle Database Free 26ai (`node-oracledb` Thin Mode)  
**Authentication:** `Authorization: Bearer <jwt_token>` for protected endpoints  
**Response Envelope:**
```json
{
  "success": true,
  "message": "Success",
  "data": {}
}
```

---

## 1. Health Check
- **`GET /api/health`** — Verifies Express server health and live Oracle Thin Mode connection (`SELECT 1 FROM DUAL`).

---

## 1A. Authentication & Profile (`/api/auth`)
| Method | Endpoint | Access | Description | Body |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register/customer` | Public | Register `CUSTOMER` (bcrypt hash + auto cart) | `{ fullName, email, password, phone? }` |
| `POST` | `/api/auth/register/farmer` | Public | Register `FARMER` + `PENDING` farm profile | `{ fullName, email, password, farmName, farmLocation, phone?, certificationNo?, certificationBody?, bio? }` |
| `POST` | `/api/auth/register` | Public | Register `CUSTOMER` or `FARMER` (`ADMIN` blocked with `403`) | `{ fullName, email, password, role?, ... }` |
| `POST` | `/api/auth/login` | Public | Verify password and issue JWT (`exp` + `jti`) | `{ email, password }` |
| `POST` | `/api/auth/logout` | Auth | Revoke current JWT (`jti`) server-side | — |
| `GET` | `/api/auth/me` | Auth | Get current authenticated user & farmer profile | — |
| `PATCH` | `/api/auth/me` | Auth | Update own profile (and own farm info for `FARMER`) | `{ fullName?, phone?, farmName?, farmLocation?, bio? }` |
| `PATCH` | `/api/auth/change-password` | Auth | Verify current password & update bcrypt hash | `{ currentPassword, newPassword }` |

---

## 2. Users (`/api/users`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | List users (password hashes omitted) | `?role=CUSTOMER\|FARMER\|ADMIN&status=ACTIVE` |
| `GET` | `/api/users/:id` | Get single user profile | — |
| `POST` | `/api/users` | Create user (`CUSTOMER` or `FARMER`, password hashed with bcrypt) | `{ fullName, email, password, phone?, role? }` |
| `PATCH` | `/api/users/:id` | Update user name/phone | `{ fullName?, phone? }` |
| `GET` | `/api/users/:id/addresses` | List shipping addresses | — |
| `POST` | `/api/users/:id/addresses` | Add shipping address | `{ recipientName, phone, streetLine, city, postalCode, label?, country?, isDefault? }` |

---

## 3. Categories (`/api/categories`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | List active categories | `?includeInactive=true` |
| `GET` | `/api/categories/:id` | Get category by ID | — |
| `POST` | `/api/categories` | Create category | `{ categoryName, slug?, description? }` |
| `PATCH` | `/api/categories/:id` | Update category | `{ categoryName?, slug?, description?, isActive? }` |

---

## 4. Farmers (`/api/farmers`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/farmers` | List farmer profiles | `?verificationStatus=PENDING\|APPROVED\|REJECTED` |
| `GET` | `/api/farmers/:id` | Get farmer profile + gross revenue | — |
| `POST` | `/api/farmers` | Register farm profile (starts `PENDING`) | `{ userId, farmName, farmLocation, certificationNo?, certificationBody?, bio? }` |
| `PATCH` | `/api/farmers/:id` | Update farm profile | `{ farmName?, farmLocation?, certificationNo?, certificationBody?, bio? }` |

---

## 5. Products (`/api/products`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/products` | Browse approved active catalog | `?search=&categoryId=&farmerId=&minPrice=&maxPrice=&includeUnapproved=true&limit=20&offset=0` |
| `GET` | `/api/products/:id` | Product details + stock + rating | — |
| `POST` | `/api/products` | Submit new product (`PENDING`) + create `INVENTORY` row atomically | `{ farmerId, categoryId, productName, sku, unit, price, description?, harvestDate?, organicNotes?, imageUrl?, initialStock?, reorderLevel? }` |
| `PATCH` | `/api/products/:id` | Update product details | `{ categoryId?, productName?, description?, unit?, price?, organicNotes?, imageUrl?, isActive? }` |

---

## 6. Inventory (`/api/inventory`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/inventory` | View `VW_INVENTORY_HEALTH` | `?status=IN_STOCK\|LOW_STOCK\|OUT_OF_STOCK` |
| `GET` | `/api/inventory/logs` | View `STOCK_LOGS` audit trail | `?productId=&limit=50` |
| `GET` | `/api/inventory/:productId` | Get product inventory health | — |
| `POST` | `/api/inventory/:productId/restock` | Restock product via `SP_RESTOCK_PRODUCT` | `{ addQty, actorUserId?, notes? }` |

---

## 7. Cart (`/api/cart`)
| Method | Endpoint | Description | Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cart/:userId` | Get persistent Oracle cart + live subtotal | — |
| `POST` | `/api/cart/:userId/items` | Add item (validates approved status & stock) | `{ productId, quantity }` |
| `PUT` | `/api/cart/:userId/items/:productId` | Update item quantity | `{ quantity }` |
| `DELETE` | `/api/cart/:userId/items/:productId` | Remove item from cart | — |
| `DELETE` | `/api/cart/:userId` | Clear all items in cart | — |

---

## 8. Orders (`/api/orders`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orders` | List orders via `VW_ORDER_SUMMARY` | `?customerId=&status=` |
| `GET` | `/api/orders/:id` | Full order header, items, payment & delivery | — |
| `POST` | `/api/orders` | Atomic checkout via `SP_PLACE_ORDER` | `{ customerId, addressId, paymentMethod: "COD"\|"ONLINE_SANDBOX", deliveryFee?, notes? }` |
| `POST` | `/api/orders/:id/cancel` | Cancel order & restore stock once via `SP_CANCEL_ORDER` | `{ actorUserId?, reason? }` |
| `PATCH` | `/api/orders/:id/status` | Advance delivery lifecycle via `SP_UPDATE_DELIVERY_STATUS` | `{ status: "CONFIRMED"\|"PACKED"\|"SHIPPED"\|"DELIVERED", actorUserId?, notes? }` |

---

## 9. Payments (`/api/payments`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/payments` | List all payments | `?status=PENDING\|PAID\|FAILED\|REFUNDED` |
| `GET` | `/api/payments/order/:orderId` | Get payment record for an order | — |
| `PATCH` | `/api/payments/order/:orderId/status` | Update payment status | `{ paymentStatus, transactionRef? }` |

---

## 10. Reviews (`/api/reviews`)
| Method | Endpoint | Description | Body |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/reviews/product/:productId` | List reviews for a product | — |
| `POST` | `/api/reviews` | Submit verified review (requires `DELIVERED` order) | `{ productId, customerId, orderId, rating, commentText? }` |
| `DELETE` | `/api/reviews/:id` | Delete review by ID | — |

---

## 11. Admin (`/api/admin`)
| Method | Endpoint | Description | Body / Query |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Platform KPIs (users, pending queues, orders, revenue, alerts) | — |
| `GET` | `/api/admin/approvals/pending` | Pending farmer verifications & product approvals | — |
| `PATCH` | `/api/admin/farmers/:farmerId/approval` | Approve or reject farmer | `{ status: "APPROVED"\|"REJECTED", adminUserId }` |
| `PATCH` | `/api/admin/products/:productId/approval` | Approve or reject product | `{ status: "APPROVED"\|"REJECTED", adminUserId, rejectionReason? }` |
| `PATCH` | `/api/admin/users/:userId/status` | Activate or suspend user | `{ status: "ACTIVE"\|"PENDING"\|"SUSPENDED" }` |
| `GET` | `/api/admin/reports/sales` | Sales report via `SP_GET_SALES_REPORT` + farmer & category views | `?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` |
