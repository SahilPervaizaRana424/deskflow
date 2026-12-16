require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { cleanDb, createTenant, createUser } = require('./helpers');
const RefreshToken = require('../src/models/RefreshToken');
const Tenant = require('../src/models/Tenant');
const User = require('../src/models/User');

const BASE = '/api/v1/auth';

describe('Authentication', () => {
  beforeEach(cleanDb);

  // ── Company Registration ─────────────────────────────────────────────────
  describe('POST /auth/register (company registration)', () => {
    it('creates tenant and admin on valid payload', async () => {
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({
          companyName: 'Acme Corp',
          companySlug: 'acme',
          name: 'Alice Admin',
          email: 'alice@acme.com',
          password: 'Password1!',
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.tenant.slug).toBe('acme');
      expect(res.body.data.user.role).toBe('admin');
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('returns 409 on duplicate slug', async () => {
      await createTenant({ slug: 'acme', name: 'Acme' });
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({
          companyName: 'Acme Corp 2',
          companySlug: 'acme',
          name: 'Bob',
          email: 'bob@acme.com',
          password: 'Password1!',
        });

      expect(res.status).toBe(409);
    });

    it('rejects invalid slug characters', async () => {
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({
          companyName: 'Bad Slug Co',
          companySlug: 'Bad Slug!',
          name: 'Bob',
          email: 'bob@bad.com',
          password: 'Password1!',
        });

      expect(res.status).toBe(422);
    });
  });

  // ── Login ────────────────────────────────────────────────────────────────
  describe('POST /auth/login', () => {
    let tenant;

    beforeEach(async () => {
      tenant = await createTenant({ slug: 'logintest', name: 'Login Test' });
      await createUser(tenant, { email: 'login@test.com', role: 'admin' });
    });

    it('returns tokens on valid credentials', async () => {
      const res = await request(app)
        .post(`${BASE}/login`)
        .set('X-Tenant-Slug', 'logintest')
        .send({ email: 'login@test.com', password: 'Password1!' });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
    });

    it('returns 401 on wrong password', async () => {
      const res = await request(app)
        .post(`${BASE}/login`)
        .set('X-Tenant-Slug', 'logintest')
        .send({ email: 'login@test.com', password: 'WrongPassword1!' });

      expect(res.status).toBe(401);
    });
  });

  // ── Refresh Token Rotation ───────────────────────────────────────────────
  describe('POST /auth/refresh', () => {
    let refreshToken;

    beforeEach(async () => {
      const tenant = await createTenant({ slug: 'refreshtest', name: 'Refresh Test' });
      await createUser(tenant, { email: 'refresh@test.com', role: 'admin' });

      const loginRes = await request(app)
        .post(`${BASE}/login`)
        .set('X-Tenant-Slug', 'refreshtest')
        .send({ email: 'refresh@test.com', password: 'Password1!' });

      refreshToken = loginRes.body.data.refreshToken;
    });

    it('returns new access and refresh tokens', async () => {
      const res = await request(app)
        .post(`${BASE}/refresh`)
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.refreshToken).not.toBe(refreshToken);
    });

    it('rejects reuse of old refresh token', async () => {
      // Use the token once
      await request(app).post(`${BASE}/refresh`).send({ refreshToken });

      // Reuse should fail
      const res = await request(app)
        .post(`${BASE}/refresh`)
        .send({ refreshToken });

      expect(res.status).toBe(401);
    });
  });

  // ── Logout ───────────────────────────────────────────────────────────────
  describe('POST /auth/logout', () => {
    it('revokes refresh token', async () => {
      const tenant = await createTenant({ slug: 'logouttest', name: 'Logout Test' });
      await createUser(tenant, { email: 'logout@test.com', role: 'admin' });

      const loginRes = await request(app)
        .post(`${BASE}/login`)
        .set('X-Tenant-Slug', 'logouttest')
        .send({ email: 'logout@test.com', password: 'Password1!' });

      const { refreshToken } = loginRes.body.data;

      await request(app).post(`${BASE}/logout`).send({ refreshToken });

      const count = await RefreshToken.countDocuments({ token: refreshToken });
      expect(count).toBe(0);
    });
  });

  // ── Current User ─────────────────────────────────────────────────────────
  describe('GET /auth/me', () => {
    let accessToken, tenant;

    beforeEach(async () => {
      tenant = await createTenant({ slug: 'metest', name: 'Me Test' });
      await createUser(tenant, { email: 'me@test.com', role: 'admin' });

      const loginRes = await request(app)
        .post(`${BASE}/login`)
        .set('X-Tenant-Slug', 'metest')
        .send({ email: 'me@test.com', password: 'Password1!' });

      accessToken = loginRes.body.data.accessToken;
    });

    it('returns full user record', async () => {
      const res = await request(app)
        .get(`${BASE}/me`)
        .set('X-Tenant-Slug', 'metest')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('me@test.com');
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('returns 401 without token', async () => {
      const res = await request(app)
        .get(`${BASE}/me`)
        .set('X-Tenant-Slug', 'metest');

      expect(res.status).toBe(401);
    });
  });
});
