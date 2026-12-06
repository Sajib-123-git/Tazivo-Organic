const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const db = require('../src/config/db');
const env = require('../src/config/env');

let server;
let baseUrl;

const created = {
  customer1Id: null,
  customer2Id: null,
  farmer1UserId: null,
  farmer1Id: null,
  farmer2UserId: null,
  farmer2Id: null,
  product1Id: null,
  product2Id: null,
  adminToken: null,
  customer1Token: null,
  customer2Token: null,
  farmer1Token: null,
  farmer2Token: null,
  defaultCategoryId: null,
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
  const catRes = await db.executeQuery(
    `SELECT CATEGORY_ID FROM CATEGORIES WHERE IS_ACTIVE = 1 FETCH FIRST 1 ROWS ONLY`
  );
  created.defaultCategoryId = catRes.rows[0].CATEGORY_ID;

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  try {
    for (const pid of [created.product1Id, created.product2Id].filter(Boolean)) {
      await db.executeQuery(`DELETE FROM STOCK_LOGS WHERE PRODUCT_ID = :pid`, { pid });
      await db.executeQuery(`DELETE FROM PRODUCTS WHERE PRODUCT_ID = :pid`, { pid });
    }
    for (const fid of [created.farmer1Id, created.farmer2Id].filter(Boolean)) {
      await db.executeQuery(`DELETE FROM FARMERS WHERE FARMER_ID = :fid`, { fid });
    }
    for (const userId of [
      created.customer1Id,
      created.customer2Id,
      created.farmer1UserId,
      created.farmer2UserId,
    ].filter(Boolean)) {
      await db.executeQuery(`DELETE FROM USERS WHERE USER_ID = :userId`, { userId });
    }
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await db.closePool();
  }
});

test('1. Customer & Farmer registration hashes passwords, blocks ADMIN signup, and validates payloads', async () => {
  // Invalid registration payload
  const badReg = await api('POST', '/auth/register/customer', {
    fullName: 'X',
    email: 'invalid',
    password: '123',
  });
  assert.equal(badReg.status, 400);

  // Block ADMIN self-registration
  const adminSignup = await api('POST', '/auth/register', {
    fullName: 'Fake Admin',
    email: `fakeadmin.${Date.now()}@example.com`,
    password: 'Password123!',
    role: 'ADMIN',
  });
  assert.equal(adminSignup.status, 403);

  // Register Customer 1 & Customer 2
  const ts = Date.now();
  const c1 = await api('POST', '/auth/register/customer', {
    fullName: 'Auth Customer One',
    email: `auth.cust1.${ts}@example.com`,
    phone: '+8801711111111',
    password: 'CustPassword123!',
  });
  assert.equal(c1.status, 201);
  assert.equal(c1.body.data.user.ROLE_NAME, 'CUSTOMER');
  assert.equal(c1.body.data.user.PASSWORD_HASH, undefined);
  assert.ok(c1.body.data.token);
  created.customer1Id = c1.body.data.user.USER_ID;
  created.customer1Token = c1.body.data.token;

  const c2 = await api('POST', '/auth/register/customer', {
    fullName: 'Auth Customer Two',
    email: `auth.cust2.${ts}@example.com`,
    password: 'CustPassword123!',
  });
  assert.equal(c2.status, 201);
  created.customer2Id = c2.body.data.user.USER_ID;
  created.customer2Token = c2.body.data.token;

  // Register Farmer 1 & Farmer 2
  const f1 = await api('POST', '/auth/register/farmer', {
    fullName: 'Auth Farmer One',
    email: `auth.farm1.${ts}@example.com`,
    password: 'FarmPassword123!',
    farmName: `Auth Farm One ${ts}`,
    farmLocation: 'Rajshahi',
  });
  assert.equal(f1.status, 201);
  assert.equal(f1.body.data.user.ROLE_NAME, 'FARMER');
  assert.equal(f1.body.data.farmer.VERIFICATION_STATUS, 'PENDING');
  assert.equal(f1.body.data.user.PASSWORD_HASH, undefined);
  created.farmer1UserId = f1.body.data.user.USER_ID;
  created.farmer1Id = f1.body.data.farmer.FARMER_ID;
  created.farmer1Token = f1.body.data.token;

  const f2 = await api('POST', '/auth/register/farmer', {
    fullName: 'Auth Farmer Two',
    email: `auth.farm2.${ts}@example.com`,
    password: 'FarmPassword123!',
    farmName: `Auth Farm Two ${ts}`,
    farmLocation: 'Khulna',
  });
  assert.equal(f2.status, 201);
  created.farmer2UserId = f2.body.data.user.USER_ID;
  created.farmer2Id = f2.body.data.farmer.FARMER_ID;
  created.farmer2Token = f2.body.data.token;

  // Verify bcrypt hash stored in Oracle (never plain-text)
  const dbRow = await db.executeQuery(
    `SELECT PASSWORD_HASH FROM USERS WHERE USER_ID = :userId`,
    { userId: created.customer1Id }
  );
  assert.ok(dbRow.rows[0].PASSWORD_HASH.startsWith('$2'));
  assert.notEqual(dbRow.rows[0].PASSWORD_HASH, 'CustPassword123!');
});

test('2. Secure Login works for seeded Admin & new users, and rejects wrong passwords', async () => {
  const badLogin = await api('POST', '/auth/login', {
    email: 'admin@tazivo.org',
    password: 'wrong-password',
  });
  assert.equal(badLogin.status, 401);

  const adminLogin = await api('POST', '/auth/login', {
    email: 'admin@tazivo.org',
    password: 'password',
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.body.data.user.ROLE_NAME, 'ADMIN');
  assert.equal(adminLogin.body.data.user.PASSWORD_HASH, undefined);
  created.adminToken = adminLogin.body.data.token;
});

test('3. Token validation rejects missing, tampered, and expired JWTs', async () => {
  const noToken = await api('GET', '/auth/me');
  assert.equal(noToken.status, 401);

  const badToken = await api('GET', '/auth/me', null, 'invalid.jwt.token');
  assert.equal(badToken.status, 401);

  const expiredToken = jwt.sign(
    { sub: created.customer1Id, role: 'CUSTOMER', jti: 'expired-jti' },
    env.jwt.secret,
    { expiresIn: -10 }
  );
  const expRes = await api('GET', '/auth/me', null, expiredToken);
  assert.equal(expRes.status, 401);
  assert.match(expRes.body.message, /expired/i);
});

test('4. Profile management & password change update Oracle and verify new password', async () => {
  const me = await api('GET', '/auth/me', null, created.customer1Token);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.USER_ID, created.customer1Id);

  const updated = await api(
    'PATCH',
    '/auth/me',
    { fullName: 'Updated Customer One', phone: '+8801722222222' },
    created.customer1Token
  );
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.user.FULL_NAME, 'Updated Customer One');

  const wrongCurPwd = await api(
    'PATCH',
    '/auth/change-password',
    { currentPassword: 'WrongPassword', newPassword: 'NewPassword123!' },
    created.customer1Token
  );
  assert.equal(wrongCurPwd.status, 401);

  const changed = await api(
    'PATCH',
    '/auth/change-password',
    { currentPassword: 'CustPassword123!', newPassword: 'NewPassword123!' },
    created.customer1Token
  );
  assert.equal(changed.status, 200);

  const loginNewPwd = await api('POST', '/auth/login', {
    email: me.body.data.user.EMAIL,
    password: 'NewPassword123!',
  });
  assert.equal(loginNewPwd.status, 200);
  created.customer1Token = loginNewPwd.body.data.token;
});

test('5. RBAC protects Admin APIs and prevents cross-farmer and cross-customer access', async () => {
  // Customer & Farmer cannot access Admin dashboard or approval endpoints
  const custAdmin = await api('GET', '/admin/dashboard', null, created.customer1Token);
  assert.equal(custAdmin.status, 403);

  const farmAdmin = await api('GET', '/admin/approvals/pending', null, created.farmer1Token);
  assert.equal(farmAdmin.status, 403);

  // Admin can access dashboard
  const okAdmin = await api('GET', '/admin/dashboard', null, created.adminToken);
  assert.equal(okAdmin.status, 200);

  // Farmer 1 submits Product 1; Farmer 2 submits Product 2
  const ts = Date.now();
  const p1 = await api(
    'POST',
    '/products',
    {
      categoryId: created.defaultCategoryId,
      productName: 'Farmer 1 Beans',
      sku: `F1-${ts}`,
      unit: '1kg',
      price: 110,
      initialStock: 15,
    },
    created.farmer1Token
  );
  assert.equal(p1.status, 201);
  created.product1Id = p1.body.data.PRODUCT_ID;

  const p2 = await api(
    'POST',
    '/products',
    {
      categoryId: created.defaultCategoryId,
      productName: 'Farmer 2 Squash',
      sku: `F2-${ts}`,
      unit: '1kg',
      price: 95,
      initialStock: 12,
    },
    created.farmer2Token
  );
  assert.equal(p2.status, 201);
  created.product2Id = p2.body.data.PRODUCT_ID;

  // Farmer 1 CANNOT modify or restock Farmer 2's product
  const crossEdit = await api(
    'PATCH',
    `/products/${created.product2Id}`,
    { price: 1 },
    created.farmer1Token
  );
  assert.equal(crossEdit.status, 403);

  const crossRestock = await api(
    'POST',
    `/inventory/${created.product2Id}/restock`,
    { addQty: 50 },
    created.farmer1Token
  );
  assert.equal(crossRestock.status, 403);

  const crossInvRead = await api(
    'GET',
    `/inventory/${created.product2Id}`,
    null,
    created.farmer1Token
  );
  assert.equal(crossInvRead.status, 403);

  // Customer 1 CANNOT access Customer 2's cart or profile
  const crossCart = await api(
    'GET',
    `/cart/${created.customer2Id}`,
    null,
    created.customer1Token
  );
  assert.equal(crossCart.status, 403);

  const crossUser = await api(
    'GET',
    `/users/${created.customer2Id}`,
    null,
    created.customer1Token
  );
  assert.equal(crossUser.status, 403);
});

test('6. Logout revokes JWT and suspended accounts are immediately blocked', async () => {
  // Logout revokes Customer 2 token
  const logoutRes = await api('POST', '/auth/logout', {}, created.customer2Token);
  assert.equal(logoutRes.status, 200);

  const afterLogout = await api('GET', '/auth/me', null, created.customer2Token);
  assert.equal(afterLogout.status, 401);

  // Suspend Customer 1 -> existing token immediately blocked with 403
  const suspend = await api(
    'PATCH',
    `/admin/users/${created.customer1Id}/status`,
    { status: 'SUSPENDED' },
    created.adminToken
  );
  assert.equal(suspend.status, 200);

  const suspendedAccess = await api('GET', '/auth/me', null, created.customer1Token);
  assert.equal(suspendedAccess.status, 403);
});
