require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { cleanDb, createTenant, createUser } = require('./helpers');

const BASE = '/api/v1';

const loginAs = async (slug, email) => {
  const res = await request(app)
    .post(`${BASE}/auth/login`)
    .set('X-Tenant-Slug', slug)
    .send({ email, password: 'Password1!' });
  return res.body.data?.accessToken;
};

describe('Tickets', () => {
  let tenant, adminToken, agentToken, customerToken;

  beforeEach(async () => {
    await cleanDb();
    tenant = await createTenant({ slug: 'ticketco', name: 'Ticket Co' });
    await createUser(tenant, { email: 'admin@t.com',   role: 'admin' });
    await createUser(tenant, { email: 'agent@t.com',   role: 'agent' });
    await createUser(tenant, { email: 'cust@t.com',    role: 'customer' });

    adminToken    = await loginAs('ticketco', 'admin@t.com');
    agentToken    = await loginAs('ticketco', 'agent@t.com');
    customerToken = await loginAs('ticketco', 'cust@t.com');
  });

  const createTicket = (token, overrides = {}) =>
    request(app)
      .post(`${BASE}/tickets`)
      .set('X-Tenant-Slug', 'ticketco')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Test Ticket', description: 'A test description', priority: 'medium', ...overrides });

  // ── Creation ─────────────────────────────────────────────────────────────
  describe('POST /tickets', () => {
    it('customer can create a ticket', async () => {
      const res = await createTicket(customerToken);
      expect(res.status).toBe(201);
      expect(res.body.data.ticket.title).toBe('Test Ticket');
    });

    it('requires title and description', async () => {
      const res = await request(app)
        .post(`${BASE}/tickets`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ title: 'No desc' });
      expect(res.status).toBe(422);
    });
  });

  // ── Listing and Filtering ────────────────────────────────────────────────
  describe('GET /tickets', () => {
    beforeEach(async () => {
      await createTicket(customerToken, { title: 'Login bug', priority: 'high' });
      await createTicket(adminToken, { title: 'Export error', priority: 'low' });
    });

    it('admin sees all tenant tickets', async () => {
      const res = await request(app)
        .get(`${BASE}/tickets`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.tickets.length).toBeGreaterThanOrEqual(2);
    });

    it('customer sees only their own tickets', async () => {
      const res = await request(app)
        .get(`${BASE}/tickets`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(200);
      // Customer created 1 ticket (login bug)
      expect(res.body.data.tickets.length).toBe(1);
    });

    it('search filters by title', async () => {
      const res = await request(app)
        .get(`${BASE}/tickets?search=login`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.tickets.some((t) => t.title.toLowerCase().includes('login'))).toBe(true);
    });

    it('pagination returns correct structure', async () => {
      const res = await request(app)
        .get(`${BASE}/tickets?page=1&limit=1`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.body.data.pagination).toBeDefined();
      expect(res.body.data.pagination.page).toBe(1);
      expect(res.body.data.pagination.limit).toBe(1);
    });
  });

  // ── Status Transitions ───────────────────────────────────────────────────
  describe('Status transitions', () => {
    let ticketId;

    beforeEach(async () => {
      const res = await createTicket(adminToken);
      ticketId = res.body.data.ticket._id;
    });

    it('valid transition open → in_progress returns 200', async () => {
      const res = await request(app)
        .patch(`${BASE}/tickets/${ticketId}/status`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ status: 'in_progress' });
      expect(res.status).toBe(200);
    });

    it('invalid transition open → resolved returns 409', async () => {
      const res = await request(app)
        .patch(`${BASE}/tickets/${ticketId}/status`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ status: 'resolved' });
      expect(res.status).toBe(409);
    });

    it('customer cannot change status', async () => {
      // Customer creates their own ticket first
      const ticketRes = await createTicket(customerToken);
      const custTicketId = ticketRes.body.data.ticket._id;

      const res = await request(app)
        .patch(`${BASE}/tickets/${custTicketId}/status`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ status: 'in_progress' });
      expect(res.status).toBe(403);
    });

    it('agent can change status', async () => {
      const res = await request(app)
        .patch(`${BASE}/tickets/${ticketId}/status`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ status: 'in_progress' });
      expect(res.status).toBe(200);
      expect(res.body.data.ticket.status).toBe('in_progress');
    });
  });

  // ── Authorization ────────────────────────────────────────────────────────
  describe('Authorization', () => {
    it('customer receives 403 for admin user management', async () => {
      const res = await request(app)
        .get(`${BASE}/users`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${customerToken}`);
      expect(res.status).toBe(403);
    });

    it('agent cannot change user roles', async () => {
      // Get any user id
      const usersRes = await request(app)
        .get(`${BASE}/users`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${adminToken}`);
      const userId = usersRes.body.data.users[0]._id;

      const res = await request(app)
        .patch(`${BASE}/users/${userId}/role`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ role: 'admin' });
      expect(res.status).toBe(403);
    });

    it('admin can change user roles', async () => {
      const usersRes = await request(app)
        .get(`${BASE}/users`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${adminToken}`);
      // Pick a non-admin user
      const target = usersRes.body.data.users.find((u) => u.role === 'customer');

      const res = await request(app)
        .patch(`${BASE}/users/${target._id}/role`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'agent' });
      expect(res.status).toBe(200);
      expect(res.body.data.user.role).toBe('agent');
    });
  });

  // ── Internal Notes ───────────────────────────────────────────────────────
  describe('Internal Notes', () => {
    let ticketId;

    beforeEach(async () => {
      const res = await createTicket(customerToken);
      ticketId = res.body.data.ticket._id;
    });

    it('agent can post an internal note', async () => {
      const res = await request(app)
        .post(`${BASE}/tickets/${ticketId}/comments`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ body: 'Internal note here', isInternal: true });
      expect(res.status).toBe(201);
    });

    it('internal notes are hidden from customers', async () => {
      // Agent adds an internal note
      await request(app)
        .post(`${BASE}/tickets/${ticketId}/comments`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${agentToken}`)
        .send({ body: 'Secret internal note', isInternal: true });

      // Customer lists comments
      const res = await request(app)
        .get(`${BASE}/tickets/${ticketId}/comments`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      const internalNotes = res.body.data.comments.filter((c) => c.isInternal);
      expect(internalNotes.length).toBe(0);
    });

    it('customer cannot post an internal note', async () => {
      const res = await request(app)
        .post(`${BASE}/tickets/${ticketId}/comments`)
        .set('X-Tenant-Slug', 'ticketco')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ body: 'Trying to post internal', isInternal: true });
      expect(res.status).toBe(403);
    });
  });
});
