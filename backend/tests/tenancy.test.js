require('./setup');
const request = require('supertest');
const app = require('../src/app');
const { cleanDb, createTenant, createUser } = require('./helpers');

const BASE = '/api/v1';

const loginAs = async (tenantSlug, email) => {
  const res = await request(app)
    .post(`${BASE}/auth/login`)
    .set('X-Tenant-Slug', tenantSlug)
    .send({ email, password: 'Password1!' });
  return res.body.data?.accessToken;
};

describe('Multi-Tenancy Isolation', () => {
  let tenantA, tenantB, adminA, adminB, customerA, tokenAdminA, tokenAdminB, tokenCustomerA;

  beforeEach(async () => {
    await cleanDb();

    tenantA = await createTenant({ slug: 'tenant-a', name: 'Tenant A' });
    tenantB = await createTenant({ slug: 'tenant-b', name: 'Tenant B' });

    adminA    = await createUser(tenantA, { email: 'admin@a.com',    role: 'admin' });
    adminB    = await createUser(tenantB, { email: 'admin@b.com',    role: 'admin' });
    customerA = await createUser(tenantA, { email: 'customer@a.com', role: 'customer' });

    tokenAdminA    = await loginAs('tenant-a', 'admin@a.com');
    tokenAdminB    = await loginAs('tenant-b', 'admin@b.com');
    tokenCustomerA = await loginAs('tenant-a', 'customer@a.com');
  });

  it('Tenant A cannot access Tenant B tickets', async () => {
    // Create a ticket in tenant B
    const ticketRes = await request(app)
      .post(`${BASE}/tickets`)
      .set('X-Tenant-Slug', 'tenant-b')
      .set('Authorization', `Bearer ${tokenAdminB}`)
      .send({ title: 'B Ticket', description: 'Only for B', priority: 'low' });
    const ticketId = ticketRes.body.data?.ticket?._id;

    // Try to access it from tenant A
    const res = await request(app)
      .get(`${BASE}/tickets/${ticketId}`)
      .set('X-Tenant-Slug', 'tenant-a')
      .set('Authorization', `Bearer ${tokenAdminA}`);

    expect(res.status).toBe(404);
  });

  it('Tenant A cannot access Tenant B users', async () => {
    const res = await request(app)
      .get(`${BASE}/users`)
      .set('X-Tenant-Slug', 'tenant-a')
      .set('Authorization', `Bearer ${tokenAdminA}`);

    const emails = res.body.data.users.map((u) => u.email);
    expect(emails).not.toContain('admin@b.com');
  });

  it('JWT tenant mismatch is rejected', async () => {
    // tokenAdminA belongs to tenant-a; use it against tenant-b
    const res = await request(app)
      .get(`${BASE}/tickets`)
      .set('X-Tenant-Slug', 'tenant-b')
      .set('Authorization', `Bearer ${tokenAdminA}`);

    expect(res.status).toBe(403);
  });

  it('Customer A cannot access Customer B ticket', async () => {
    // Create customer B in tenant A for this test
    const customerB = await createUser(tenantA, { email: 'customer2@a.com', role: 'customer' });
    const tokenCustomerB = await loginAs('tenant-a', 'customer2@a.com');

    // Customer A creates a ticket
    const ticketRes = await request(app)
      .post(`${BASE}/tickets`)
      .set('X-Tenant-Slug', 'tenant-a')
      .set('Authorization', `Bearer ${tokenCustomerA}`)
      .send({ title: 'My Ticket', description: 'Private ticket', priority: 'low' });
    const ticketId = ticketRes.body.data?.ticket?._id;

    // Customer B tries to access it
    const res = await request(app)
      .get(`${BASE}/tickets/${ticketId}`)
      .set('X-Tenant-Slug', 'tenant-a')
      .set('Authorization', `Bearer ${tokenCustomerB}`);

    expect(res.status).toBe(404);
  });

  it('Customer A cannot access Customer B comments', async () => {
    // Customer B in tenant A creates a ticket and comment
    const customerB = await createUser(tenantA, { email: 'cust2@a.com', role: 'customer' });
    const tokenB = await loginAs('tenant-a', 'cust2@a.com');

    const ticketRes = await request(app)
      .post(`${BASE}/tickets`)
      .set('X-Tenant-Slug', 'tenant-a')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'B Only', description: 'This is customer Bs private ticket', priority: 'low' });
    const ticketId = ticketRes.body.data?.ticket?._id;

    // Customer A tries to list comments for that ticket
    const res = await request(app)
      .get(`${BASE}/tickets/${ticketId}/comments`)
      .set('X-Tenant-Slug', 'tenant-a')
      .set('Authorization', `Bearer ${tokenCustomerA}`);

    expect(res.status).toBe(404);
  });
});
