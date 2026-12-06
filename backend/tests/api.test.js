const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const db = require('../src/config/db');

let server;
let baseUrl;

// Track synthetic test entities created during the run for clean teardown
const state = {
  userId: null,
  farmerUserId: null,
  farmerId: null,
  addressId: null,
  categoryId: null,
  productId: null,
  orderId: null,
  cancelOrderId: null,
  reviewId: null,
  adminUserId: null,
};

async function api(method, path, body = null) {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== null) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, options);
  const json = await res.json();
  return { status: res.status, body: json };
}

test.before(async () => {
  await db.initPool();
  const adminRes = await db.executeQuery(
    `SELECT USER_ID FROM USERS WHERE EMAIL = 'admin@tazivo.org'`
  );
  state.adminUserId = adminRes.rows[0].USER_ID;

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  // Clean up synthetic test records while preserving seeded baseline
  try {
    if (state.reviewId) {
      await db.executeQuery(`DELETE FROM REVIEWS WHERE REVIEW_ID = :id`, { id: state.reviewId });
    }
    for (const oid of [state.orderId, state.cancelOrderId].filter(Boolean)) {
      await db.executeQuery(`DELETE FROM STOCK_LOGS WHERE REFERENCE_ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM DELIVERIES WHERE ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM PAYMENTS WHERE ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM ORDER_ITEMS WHERE ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM ORDERS WHERE ORDER_ID = :oid`, { oid });
    }
    if (state.productId) {
      await db.executeQuery(`DELETE FROM STOCK_LOGS WHERE PRODUCT_ID = :pid`, { pid: state.productId });
      await db.executeQuery(`DELETE FROM PRODUCTS WHERE PRODUCT_ID = :pid`, { pid: state.productId });
    }
    if (state.categoryId) {
      await db.executeQuery(`DELETE FROM CATEGORIES WHERE CATEGORY_ID = :cid`, { cid: state.categoryId });
    }
    if (state.farmerId) {
      await db.executeQuery(`DELETE FROM FARMERS WHERE FARMER_ID = :fid`, { fid: state.farmerId });
    }
    for (const userId of [state.userId, state.farmerUserId].filter(Boolean)) {
      await db.executeQuery(`DELETE FROM USERS WHERE USER_ID = :userId`, { userId });
    }
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await db.closePool();
  }
});

test('1. Health endpoint confirms Oracle Thin Mode connection', async () => {
  const { status, body } = await api('GET', '/health');
  assert.equal(status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.database.connected, true);
  assert.equal(body.data.database.thinMode, true);
});

test('2. Users API creates bcrypt-hashed customer, blocks duplicate email, and adds address', async () => {
  const uniqueEmail = `cust.${Date.now()}@example.com`;

  // Validation error check
  const invalid = await api('POST', '/users', { fullName: 'A', email: 'bad-email', password: '123' });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.success, false);

  const created = await api('POST', '/users', {
    fullName: 'Test Customer',
    email: uniqueEmail,
    phone: '+8801700001111',
    password: 'StrongPassword123!',
    role: 'CUSTOMER',
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.ROLE_NAME, 'CUSTOMER');
  assert.equal(created.body.data.PASSWORD_HASH, undefined);
  state.userId = created.body.data.USER_ID;

  // Verify password is stored hashed in Oracle
  const hashCheck = await db.executeQuery(
    `SELECT PASSWORD_HASH FROM USERS WHERE USER_ID = :id`,
    { id: state.userId }
  );
  assert.ok(hashCheck.rows[0].PASSWORD_HASH.startsWith('$2'));

  // Duplicate email check
  const dup = await api('POST', '/users', {
    fullName: 'Test Customer',
    email: uniqueEmail,
    password: 'StrongPassword123!',
  });
  assert.equal(dup.status, 409);

  // Add address
  const addr = await api('POST', `/users/${state.userId}/addresses`, {
    recipientName: 'Test Customer',
    phone: '+8801700001111',
    streetLine: 'Road 12, Banani',
    city: 'Dhaka',
    postalCode: '1213',
    isDefault: true,
  });
  assert.equal(addr.status, 201);
  state.addressId = addr.body.data.ADDRESS_ID;
});

test('3. Categories & Farmers APIs create category, farmer user, and farmer profile', async () => {
  const catRes = await api('POST', '/categories', {
    categoryName: `Organic Spices ${Date.now()}`,
    description: 'Whole organic spices',
  });
  assert.equal(catRes.status, 201);
  state.categoryId = catRes.body.data.CATEGORY_ID;

  const farmerUserRes = await api('POST', '/users', {
    fullName: 'Test Farmer User',
    email: `farmer.${Date.now()}@example.com`,
    password: 'FarmerPassword123!',
    role: 'FARMER',
  });
  assert.equal(farmerUserRes.status, 201);
  state.farmerUserId = farmerUserRes.body.data.USER_ID;

  const farmerRes = await api('POST', '/farmers', {
    userId: state.farmerUserId,
    farmName: `Sylhet Spice Farm ${Date.now()}`,
    farmLocation: 'Sylhet, Bangladesh',
    certificationNo: 'BD-TEST-999',
  });
  assert.equal(farmerRes.status, 201);
  assert.equal(farmerRes.body.data.VERIFICATION_STATUS, 'PENDING');
  state.farmerId = farmerRes.body.data.FARMER_ID;
});

test('4. Products & Admin Approval workflow controls public storefront visibility', async () => {
  const sku = `TZV-TST-${Date.now()}`;
  const prodRes = await api('POST', '/products', {
    farmerId: state.farmerId,
    categoryId: state.categoryId,
    productName: 'Organic Turmeric Powder',
    sku,
    unit: '250g',
    price: 180,
    initialStock: 20,
    reorderLevel: 5,
  });
  assert.equal(prodRes.status, 201);
  assert.equal(prodRes.body.data.APPROVAL_STATUS, 'PENDING');
  state.productId = prodRes.body.data.PRODUCT_ID;

  // Before approval, product must NOT appear in public catalog
  const beforeList = await api('GET', `/products?categoryId=${state.categoryId}`);
  assert.equal(beforeList.status, 200);
  assert.equal(beforeList.body.data.length, 0);

  // Admin approves farmer & product
  const approveFarmer = await api('PATCH', `/admin/farmers/${state.farmerId}/approval`, {
    status: 'APPROVED',
    adminUserId: state.adminUserId,
  });
  assert.equal(approveFarmer.status, 200);

  const approveProd = await api('PATCH', `/admin/products/${state.productId}/approval`, {
    status: 'APPROVED',
    adminUserId: state.adminUserId,
  });
  assert.equal(approveProd.status, 200);

  // Now product appears in public catalog
  const afterList = await api('GET', `/products?categoryId=${state.categoryId}`);
  assert.equal(afterList.status, 200);
  assert.equal(afterList.body.data.length, 1);
  assert.equal(afterList.body.data[0].PRODUCT_ID, state.productId);
});

test('5. Inventory API restocks product and records audit logs', async () => {
  const restock = await api('POST', `/inventory/${state.productId}/restock`, {
    addQty: 10,
    actorUserId: state.farmerUserId,
    notes: 'Fresh batch restock',
  });
  assert.equal(restock.status, 200);
  assert.equal(restock.body.data.QUANTITY_AVAILABLE, 30);

  const logs = await api('GET', `/inventory/logs?productId=${state.productId}`);
  assert.equal(logs.status, 200);
  assert.ok(logs.body.data.some((l) => l.CHANGE_TYPE === 'RESTOCK'));
});

test('6. Cart, Orders, Payments, Delivery Tracking & Reviews end-to-end flow', async () => {
  // Add to cart
  const addCart = await api('POST', `/cart/${state.userId}/items`, {
    productId: state.productId,
    quantity: 2,
  });
  assert.equal(addCart.status, 201);
  assert.equal(addCart.body.data.subtotal, 360);

  // Place COD order
  const orderRes = await api('POST', '/orders', {
    customerId: state.userId,
    addressId: state.addressId,
    paymentMethod: 'COD',
    deliveryFee: 60,
  });
  assert.equal(orderRes.status, 201);
  assert.equal(orderRes.body.data.TOTAL_AMOUNT, 420);
  assert.equal(orderRes.body.data.PAYMENT_STATUS, 'PENDING');
  state.orderId = orderRes.body.data.ORDER_ID;

  // Verify stock deducted from 30 -> 28
  const invAfterOrder = await api('GET', `/inventory/${state.productId}`);
  assert.equal(invAfterOrder.body.data.QUANTITY_AVAILABLE, 28);

  // Review must be rejected before DELIVERED
  const earlyReview = await api('POST', '/reviews', {
    productId: state.productId,
    customerId: state.userId,
    orderId: state.orderId,
    rating: 5,
    commentText: 'Too early',
  });
  assert.equal(earlyReview.status, 400);

  // Advance order to DELIVERED (auto-marks COD payment PAID)
  const delivered = await api('PATCH', `/orders/${state.orderId}/status`, {
    status: 'DELIVERED',
    actorUserId: state.adminUserId,
    notes: 'Delivered to customer',
  });
  assert.equal(delivered.status, 200);
  assert.equal(delivered.body.data.ORDER_STATUS, 'DELIVERED');

  const payment = await api('GET', `/payments/order/${state.orderId}`);
  assert.equal(payment.status, 200);
  assert.equal(payment.body.data.PAYMENT_STATUS, 'PAID');

  // Submit verified review
  const reviewRes = await api('POST', '/reviews', {
    productId: state.productId,
    customerId: state.userId,
    orderId: state.orderId,
    rating: 5,
    commentText: 'Pure organic turmeric aroma!',
  });
  assert.equal(reviewRes.status, 201);
  state.reviewId = reviewRes.body.data.REVIEW_ID;

  // Place second order and cancel it to verify stock restore
  await api('POST', `/cart/${state.userId}/items`, { productId: state.productId, quantity: 3 });
  const order2 = await api('POST', '/orders', {
    customerId: state.userId,
    addressId: state.addressId,
    paymentMethod: 'ONLINE_SANDBOX',
  });
  assert.equal(order2.status, 201);
  state.cancelOrderId = order2.body.data.ORDER_ID;

  const cancelled = await api('POST', `/orders/${state.cancelOrderId}/cancel`, {
    actorUserId: state.userId,
    reason: 'Changed mind',
  });
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.ORDER_STATUS, 'CANCELLED');

  const invAfterCancel = await api('GET', `/inventory/${state.productId}`);
  assert.equal(invAfterCancel.body.data.QUANTITY_AVAILABLE, 28);
});

test('7. Admin Dashboard, Pending Queue & Sales Report endpoints return Oracle analytics', async () => {
  const [dash, pending, sales] = await Promise.all([
    api('GET', '/admin/dashboard'),
    api('GET', '/admin/approvals/pending'),
    api('GET', '/admin/reports/sales'),
  ]);

  assert.equal(dash.status, 200);
  assert.ok(dash.body.data.TOTAL_ORDERS >= 1);
  assert.equal(pending.status, 200);
  assert.ok(Array.isArray(pending.body.data.pendingFarmers));
  assert.equal(sales.status, 200);
  assert.ok(Array.isArray(sales.body.data.dailySales));
  assert.ok(Array.isArray(sales.body.data.farmerSales));
  assert.ok(Array.isArray(sales.body.data.categorySales));
});
