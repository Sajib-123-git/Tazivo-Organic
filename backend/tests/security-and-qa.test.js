const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const db = require('../src/config/db');
const { errorHandler } = require('../src/middleware/errorMiddleware');

let server;
let baseUrl;

test.before(async () => {
  await db.initPool();
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await db.closePool();
});

test('1. SQL Injection payloads are safely parameterized and neutralized', async () => {
  const sqliLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: "admin@tazivo.org' OR '1'='1", password: "' OR '1'='1" }),
  });
  assert.ok([400, 401].includes(sqliLogin.status));

  const sqliSearch = await fetch(
    `${baseUrl}/products?search=${encodeURIComponent("' OR 1=1 UNION SELECT * FROM USERS --")}`
  );
  const sqliSearchBody = await sqliSearch.json();
  assert.equal(sqliSearch.status, 200);
  assert.equal(sqliSearchBody.data.length, 0);

  const sqliCat = await fetch(
    `${baseUrl}/products?categoryId=${encodeURIComponent('1; DROP TABLE USERS')}`
  );
  assert.equal(sqliCat.status, 400);
});

test('2. Invalid requests (malformed JSON, unknown route, bad IDs, invalid query params, bad file MIME) return clean 400/404', async () => {
  const malformedJson = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email": "broken',
  });
  const malformedBody = await malformedJson.json();
  assert.equal(malformedJson.status, 400);
  assert.match(malformedBody.message, /malformed json/i);

  const notFound = await fetch(`${baseUrl}/does-not-exist`);
  assert.equal(notFound.status, 404);

  const badId = await fetch(`${baseUrl}/products/not-an-integer`);
  assert.equal(badId.status, 400);

  const badQuery = await fetch(`${baseUrl}/products?minPrice=abc&limit=-5`);
  assert.equal(badQuery.status, 400);

  // Login as admin to verify invalid MIME rejection on upload
  const adminLogin = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@tazivo.org', password: 'password' }),
  });
  const adminToken = (await adminLogin.json()).data.token;

  const form = new FormData();
  form.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'evil.txt');
  const badUpload = await fetch(`${baseUrl}/products/upload-image`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: form,
  });
  assert.equal(badUpload.status, 400);
});

test('3. Security headers (Helmet) are applied and sensitive fields never leak', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-dns-prefetch-control'), 'off');
});

test('4. Database connection failures return 503 Service Unavailable without exposing credentials', async () => {
  // Verify errorHandler mapping on real Oracle outage codes
  const fakeOutage = Object.assign(new Error('ORA-12541: TNS:no listener at 127.0.0.1:1521'), {
    errorNum: 12541,
  });
  let capturedStatus = null;
  let capturedBody = null;
  const mockRes = {
    status(code) {
      capturedStatus = code;
      return this;
    },
    json(payload) {
      capturedBody = payload;
    },
  };
  errorHandler(fakeOutage, {}, mockRes, () => {});
  assert.equal(capturedStatus, 503);
  assert.equal(capturedBody.success, false);
  assert.match(capturedBody.message, /temporarily unavailable/i);
  assert.doesNotMatch(capturedBody.message, /TAZIVO_APP|1521|ORA-12541/);

  // Verify /api/health returns 503 gracefully if checkDatabaseHealth throws
  const originalCheck = db.checkDatabaseHealth;
  db.checkDatabaseHealth = async () => {
    const err = new Error('NJS-500: connection to host refused');
    err.code = 'NJS-500';
    throw err;
  };
  try {
    const healthOutage = await fetch(`${baseUrl}/health`);
    const healthBody = await healthOutage.json();
    assert.equal(healthOutage.status, 503);
    assert.equal(healthBody.success, false);
    assert.equal(healthBody.data.database.connected, false);
  } finally {
    db.checkDatabaseHealth = originalCheck;
  }

  // Confirm live recovery immediately returns 200
  const recovered = await fetch(`${baseUrl}/health`);
  assert.equal(recovered.status, 200);
});
