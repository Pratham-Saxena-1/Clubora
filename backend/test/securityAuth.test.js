const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');

const User = require('../src/models/User');
const { getRefreshCookieOptions, refresh, logout } = require('../src/controllers/authController');
const { getProfile, deleteAccount, changePassword } = require('../src/controllers/userController');
const { generateRefreshToken } = require('../src/utils/token');

function mockRes() {
  return {
    statusCode: 200,
    jsonBody: null,
    cookiesSet: {},
    cookiesCleared: [],
    status(c) { this.statusCode = c; return this; },
    json(b) { this.jsonBody = b; return this; },
    cookie(name, val, opts) { this.cookiesSet[name] = { val, opts }; return this; },
    clearCookie(name, opts) { this.cookiesCleared.push({ name, opts }); return this; },
  };
}

test('production refresh cookies include SameSite=None and Secure for cross-origin Vercel + Render', () => {
  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try {
    const opts = getRefreshCookieOptions(true);
    assert.equal(opts.httpOnly, true);
    assert.equal(opts.secure, true);
    assert.equal(opts.sameSite, 'none');
  } finally {
    process.env.NODE_ENV = prevEnv;
  }
});

test('getProfile prevents reading other user profiles (IDOR 403)', async () => {
  const res = mockRes();
  await getProfile(
    { params: { id: 'victim' }, user: { id: 'attacker', role: 'Student' } },
    res,
    (e) => { throw e; }
  );
  assert.equal(res.statusCode, 403);
});

test('deleteAccount rejects mismatched email or wrong password cleanly with 401', async () => {
  const origFindById = User.findById;
  const hash = await bcrypt.hash('CorrectPass1!', 4);
  User.findById = async (id) => (id === 'u1' ? { _id: 'u1', email: 'riya@edu.in', password: hash, role: 'Student' } : null);

  try {
    const wrongEmailRes = mockRes();
    await deleteAccount(
      { params: { id: 'u1' }, user: { id: 'u1', role: 'Student' }, body: { email: 'other@edu.in', password: 'CorrectPass1!' } },
      wrongEmailRes,
      (e) => { throw e; }
    );
    assert.equal(wrongEmailRes.statusCode, 401);

    const wrongPassRes = mockRes();
    await deleteAccount(
      { params: { id: 'u1' }, user: { id: 'u1', role: 'Student' }, body: { email: 'RIYA@EDU.IN', password: 'wrong' } },
      wrongPassRes,
      (e) => { throw e; }
    );
    assert.equal(wrongPassRes.statusCode, 401);
  } finally {
    User.findById = origFindById;
  }
});

test('changePassword increments tokenVersion and blocks short passwords', async () => {
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret';

  const origFindById = User.findById;
  const hash = await bcrypt.hash('OldPass1!', 4);
  const userDoc = {
    _id: 'u1',
    email: 'riya@edu.in',
    password: hash,
    tokenVersion: 2,
    async save() { return this; },
  };
  User.findById = async () => userDoc;

  try {
    const shortRes = mockRes();
    await changePassword(
      { params: { id: 'u1' }, user: { id: 'u1' }, body: { email: 'riya@edu.in', currentPassword: 'OldPass1!', newPassword: '123' } },
      shortRes,
      (e) => { throw e; }
    );
    assert.equal(shortRes.statusCode, 400);

    const okRes = mockRes();
    await changePassword(
      { params: { id: 'u1' }, user: { id: 'u1' }, body: { email: 'RIYA@EDU.IN', currentPassword: 'OldPass1!', newPassword: 'NewPass123!' } },
      okRes,
      (e) => { throw e; }
    );
    assert.equal(okRes.statusCode, 200);
    assert.equal(userDoc.tokenVersion, 3);
    assert.ok(okRes.cookiesSet.refreshToken);
  } finally {
    User.findById = origFindById;
  }
});

test('refresh rotates cookie and logout only bumps tokenVersion when version matches', async () => {
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret';

  const origFindById = User.findById;
  const origFindOneAndUpdate = User.findOneAndUpdate;
  let logoutFilter = null;

  User.findById = async () => ({ _id: 'u1', role: 'Student', tokenVersion: 5 });
  User.findOneAndUpdate = async (filter) => { logoutFilter = filter; return {}; };

  try {
    const token = generateRefreshToken('u1', 5);
    const resRef = mockRes();
    await refresh({ cookies: { refreshToken: token } }, resRef);
    assert.equal(resRef.statusCode, 200);
    assert.ok(resRef.jsonBody.accessToken);
    assert.ok(resRef.cookiesSet.refreshToken);

    const resOut = mockRes();
    await logout({ cookies: { refreshToken: token } }, resOut, (e) => { throw e; });
    assert.deepEqual(logoutFilter, { _id: 'u1', tokenVersion: 5 });
    assert.equal(resOut.cookiesCleared[0].name, 'refreshToken');
  } finally {
    User.findById = origFindById;
    User.findOneAndUpdate = origFindOneAndUpdate;
  }
});
