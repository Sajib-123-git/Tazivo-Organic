const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const db = require('../src/config/db');

let server;
let baseUrl;

const state = {
  userId: null,
  customerToken: null,
  farmerUserId: null,
  farmerId: null,
  farmerToken: null,
  addressId: null,
  categoryId: null,
  productId: null,
  orderId: null,
  cancelOrderId: null,
  reviewId: null,
  adminUserId: null,
  adminToken: null,
};

async function api(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const options = { method, headers };
  if (body !== null) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, options);
  const json = await res.json();
  return { status: res.status, body: json };
}

test.before(async () => {
  await db.initPool();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });

  const adminLogin = await api('POST', '/auth/login', {
    email: 'admin@tazivo.org',
    password: 'password',
  });
  state.adminUserId = adminLogin.body.data.user.USER_ID;
  state.adminToken = adminLogin.body.data.token;
});

test.after(async () => {
  try {
    if (state.userId) {
    await db.executeQuery(`DELETE FROM COMPLAINTS WHERE USER_ID = :userId`, { userId: state.userId });
  }
  if (state.reviewId) {
      await db.executeQuery(`DELETE FROM REVIEWS WHERE REVIEW_ID = :id`, { id: state.reviewId });
    }
    for (const oid of [state.orderId, state.cancelOrderId].filter(Boolean)) {
      await db.executeQuery(`DELETE FROM AUDIT_LOGS WHERE ENTITY_NAME = 'ORDERS' AND ENTITY_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM STOCK_LOGS WHERE REFERENCE_ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM DELIVERIES WHERE ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM PAYMENTS WHERE ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM ORDER_ITEMS WHERE ORDER_ID = :oid`, { oid });
      await db.executeQuery(`DELETE FROM ORDERS WHERE ORDER_ID = :oid`, { oid });
    }
    if (state.productId) {
      await db.executeQuery(`DELETE FROM AUDIT_LOGS WHERE ENTITY_NAME = 'PRODUCTS' AND ENTITY_ID = :pid`, { pid: state.productId });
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

test('2. Customer registration, duplicate email guard, and authenticated address creation', async () => {
  const uniqueEmail = `cust.${Date.now()}@example.com`;

  const created = await api('POST', '/auth/register/customer', {
    fullName: 'Test Customer',
    email: uniqueEmail,
    phone: '+8801700001111',
    password: 'StrongPassword123!',
  });
  assert.equal(created.status, 201);
  state.userId = created.body.data.user.USER_ID;
  state.customerToken = created.body.data.token;

  const dup = await api('POST', '/auth/register/customer', {
    fullName: 'Test Customer',
    email: uniqueEmail,
    password: 'StrongPassword123!',
  });
  assert.equal(dup.status, 409);

  const addr = await api(
    'POST',
    `/users/${state.userId}/addresses`,
    {
      recipientName: 'Test Customer',
      phone: '+8801700001111',
      streetLine: 'Road 12, Banani',
      city: 'Dhaka',
      postalCode: '1213',
      isDefault: true,
    },
    state.customerToken
  );
  assert.equal(addr.status, 201);
  state.addressId = addr.body.data.ADDRESS_ID;
});

test('3. Admin creates category and Farmer registers farm profile', async () => {
  const catRes = await api(
    'POST',
    '/categories',
    {
      categoryName: `Organic Spices ${Date.now()}`,
      description: 'Whole organic spices',
    },
    state.adminToken
  );
  assert.equal(catRes.status, 201);
  state.categoryId = catRes.body.data.CATEGORY_ID;

  const farmerReg = await api('POST', '/auth/register/farmer', {
    fullName: 'Test Farmer User',
    email: `farmer.${Date.now()}@example.com`,
    password: 'FarmerPassword123!',
    farmName: `Sylhet Spice Farm ${Date.now()}`,
    farmLocation: 'Sylhet, Bangladesh',
    certificationNo: 'BD-TEST-999',
  });
  assert.equal(farmerReg.status, 201);
  state.farmerUserId = farmerReg.body.data.user.USER_ID;
  state.farmerId = farmerReg.body.data.farmer.FARMER_ID;
  state.farmerToken = farmerReg.body.data.token;
});

test('4. Products & Admin Approval workflow controls public storefront visibility', async () => {
  const sku = `TZV-TST-${Date.now()}`;
  const prodRes = await api(
    'POST',
    '/products',
    {
      categoryId: state.categoryId,
      productName: 'Organic Turmeric Powder',
      sku,
      unit: '250g',
      price: 180,
      initialStock: 20,
      reorderLevel: 5,
    },
    state.farmerToken
  );
  assert.equal(prodRes.status, 201);
  assert.equal(prodRes.body.data.APPROVAL_STATUS, 'PENDING');
  state.productId = prodRes.body.data.PRODUCT_ID;

  const beforeList = await api('GET', `/products?categoryId=${state.categoryId}`);
  assert.equal(beforeList.status, 200);
  assert.equal(beforeList.body.data.length, 0);

  const approveFarmer = await api(
    'PATCH',
    `/admin/farmers/${state.farmerId}/approval`,
    { status: 'APPROVED' },
    state.adminToken
  );
  assert.equal(approveFarmer.status, 200);

  const approveProd = await api(
    'PATCH',
    `/admin/products/${state.productId}/approval`,
    { status: 'APPROVED' },
    state.adminToken
  );
  assert.equal(approveProd.status, 200);

  const afterList = await api('GET', `/products?categoryId=${state.categoryId}`);
  assert.equal(afterList.status, 200);
  assert.equal(afterList.body.data.length, 1);
});

test('5. Authenticated Farmer restocks own product and views audit logs', async () => {
  const restock = await api(
    'POST',
    `/inventory/${state.productId}/restock`,
    { addQty: 10, notes: 'Fresh batch restock' },
    state.farmerToken
  );
  assert.equal(restock.status, 200);
  assert.equal(restock.body.data.QUANTITY_AVAILABLE, 30);

  const logs = await api('GET', `/inventory/logs?productId=${state.productId}`, null, state.farmerToken);
  assert.equal(logs.status, 200);
  assert.ok(logs.body.data.some((l) => l.CHANGE_TYPE === 'RESTOCK'));
});

test('6. Cart, Orders, Payments, Delivery Tracking & Verified Reviews end-to-end flow', async () => {
  const addCart = await api(
    'POST',
    `/cart/${state.userId}/items`,
    { productId: state.productId, quantity: 2 },
    state.customerToken
  );
  assert.equal(addCart.status, 201);
  assert.equal(addCart.body.data.subtotal, 360);

  const idempotencyKey = `test-idem-${Date.now()}`;
  const res = await fetch(`${baseUrl}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${state.customerToken}`,
      'X-Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ addressId: state.addressId, paymentMethod: 'COD', deliveryFee: 60 }),
  });
  const orderRes = { status: res.status, body: await res.json() };
  assert.equal(orderRes.status, 201);
  assert.equal(orderRes.body.data.TOTAL_AMOUNT, 420);
  state.orderId = orderRes.body.data.ORDER_ID;

  // Retrying the exact same idempotency key must NOT create a duplicate order or deduct stock again
  const dupRes = await fetch(`${baseUrl}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${state.customerToken}`,
      'X-Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ addressId: state.addressId, paymentMethod: 'COD', deliveryFee: 60 }),
  });
  const dupBody = await dupRes.json();
  assert.equal(dupRes.status, 200);
  assert.equal(dupBody.data.ORDER_ID, state.orderId);

  // Farmer marks PACKED; Admin marks DELIVERED
  const packed = await api(
    'PATCH',
    `/orders/${state.orderId}/status`,
    { status: 'PACKED', notes: 'Packed at farm' },
    state.farmerToken
  );
  assert.equal(packed.status, 200);

  const delivered = await api(
    'PATCH',
    `/orders/${state.orderId}/status`,
    { status: 'DELIVERED', notes: 'Delivered to customer' },
    state.adminToken
  );
  assert.equal(delivered.status, 200);

  const payment = await api('GET', `/payments/order/${state.orderId}`, null, state.customerToken);
  assert.equal(payment.status, 200);
  assert.equal(payment.body.data.PAYMENT_STATUS, 'PAID');

  const reviewRes = await api(
    'POST',
    '/reviews',
    {
      productId: state.productId,
      orderId: state.orderId,
      rating: 5,
      commentText: 'Pure organic turmeric aroma!',
    },
    state.customerToken
  );
  assert.equal(reviewRes.status, 201);
  state.reviewId = reviewRes.body.data.REVIEW_ID;

  // Second order + Customer cancel restores stock
  await api(
    'POST',
    `/cart/${state.userId}/items`,
    { productId: state.productId, quantity: 3 },
    state.customerToken
  );
  const order2 = await api(
    'POST',
    '/orders',
    { addressId: state.addressId, paymentMethod: 'ONLINE_SANDBOX' },
    state.customerToken
  );
  assert.equal(order2.status, 201);
  state.cancelOrderId = order2.body.data.ORDER_ID;

  const cancelled = await api(
    'POST',
    `/orders/${state.cancelOrderId}/cancel`,
    { reason: 'Changed mind' },
    state.customerToken
  );
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.ORDER_STATUS, 'CANCELLED');
});

test('7. Admin Dashboard, Pending Queue & Sales Report endpoints return Oracle analytics', async () => {
  const [dash, pending, sales, analytics, auditHistory] = await Promise.all([
    api('GET', '/admin/dashboard', null, state.adminToken),
    api('GET', '/admin/approvals/pending', null, state.adminToken),
    api('GET', '/admin/reports/sales', null, state.adminToken),
    api('GET', '/admin/analytics?minFarmerRevenue=100', null, state.adminToken),
    api('GET', '/admin/audit-history?source=ALL&limit=20', null, state.adminToken),
  ]);

  assert.equal(dash.status, 200);
  assert.ok(dash.body.data.TOTAL_ORDERS >= 1);
  assert.equal(pending.status, 200);
  assert.equal(sales.status, 200);
  assert.equal(analytics.status, 200);
  assert.ok(analytics.body.data.kpis.LIFETIME_REVENUE >= 860);
  assert.ok(Array.isArray(analytics.body.data.monthlySales));
  assert.ok(Array.isArray(analytics.body.data.topProducts));
  assert.ok(Array.isArray(analytics.body.data.lowStock));
  assert.ok(analytics.body.data.farmerSales.every((f) => f.GROSS_REVENUE >= 100));
  assert.equal(auditHistory.status, 200);
  assert.ok(auditHistory.body.data.some((a) => a.AUDIT_SOURCE === 'ENTITY_AUDIT'));
  assert.ok(auditHistory.body.data.some((a) => a.AUDIT_SOURCE === 'STOCK_AUDIT'));

  // Farmer dashboard, sales history, deliveries, complaints & product delete/soft-deactivate
  const [farmerDash, farmerSales, adminDel] = await Promise.all([
    api('GET', '/farmers/me/dashboard', null, state.farmerToken),
    api('GET', '/farmers/me/sales', null, state.farmerToken),
    api('GET', '/admin/deliveries', null, state.adminToken),
  ]);
  assert.equal(farmerDash.status, 200);
  assert.ok(farmerDash.body.data.stats.GROSS_REVENUE >= 360);
  assert.equal(farmerSales.status, 200);
  assert.ok(farmerSales.body.data.length >= 1);
  assert.equal(adminDel.status, 200);
  assert.ok(adminDel.body.data.length >= 1);

  // Customer submits complaint; Customer cannot resolve; Admin resolves
  const compRes = await api(
    'POST',
    '/complaints',
    {
      orderId: state.orderId,
      subject: 'Late afternoon delivery inquiry',
      description: 'Checking packaging seal details on order.',
      priority: 'LOW',
    },
    state.customerToken
  );
  assert.equal(compRes.status, 201);
  const compId = compRes.body.data.COMPLAINT_ID;

  const custResolveAttempt = await api(
    'PATCH',
    `/complaints/${compId}`,
    { status: 'RESOLVED' },
    state.customerToken
  );
  assert.equal(custResolveAttempt.status, 403);

  const adminResolve = await api(
    'PATCH',
    `/complaints/${compId}`,
    { status: 'RESOLVED', adminResponse: 'Verified with courier partner.' },
    state.adminToken
  );
  assert.equal(adminResolve.status, 200);
  assert.equal(adminResolve.body.data.STATUS, 'RESOLVED');

  // Product image upload test (1x1 PNG)
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  const form = new FormData();
  form.append('image', new Blob([pngBytes], { type: 'image/png' }), 'test.png');
  const uploadRes = await fetch(`${baseUrl}/products/upload-image`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${state.farmerToken}` },
    body: form,
  });
  const uploadJson = await uploadRes.json();
  assert.equal(uploadRes.status, 201);
  assert.ok(uploadJson.data.imageUrl.startsWith('/uploads/products/'));

  // Soft-deactivate product that has existing orders
  const delRes = await api('DELETE', `/products/${state.productId}`, null, state.farmerToken);
  assert.equal(delRes.status, 200);
  assert.equal(delRes.body.data.softDeactivated, true);
});
