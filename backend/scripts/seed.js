/*
  Seed script — populates the database with:
    - 2 tenants  (acme, globex)
    - 3 users per tenant  (admin, agent, user)
    - 5 tickets per tenant with comments

  Usage:  node scripts/seed.js
  Safe to re-run — clears existing seed data first.
*/
require('../src/config/env');

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const { mongo } = require('../src/config/env');

const Tenant  = require('../src/models/Tenant');
const User    = require('../src/models/User');
const Ticket  = require('../src/models/Ticket');
const Comment = require('../src/models/Comment');

const TENANTS = [
  { name: 'Acme Corp',   slug: 'acme',   plan: 'pro' },
  { name: 'Globex Inc',  slug: 'globex', plan: 'free' },
];

const USERS_TEMPLATE = [
  { name: 'Admin User',     email: 'admin@{slug}.com',    role: 'admin',    password: 'Password1!' },
  { name: 'Agent Alice',    email: 'agent@{slug}.com',    role: 'agent',    password: 'Password1!' },
  { name: 'Customer John',  email: 'customer@{slug}.com', role: 'customer', password: 'Password1!' },
];

const TICKETS_TEMPLATE = [
  { title: 'Cannot login to dashboard',    description: 'Getting a 401 error on every login attempt since yesterday.', priority: 'urgent' },
  { title: 'Export to CSV is broken',      description: 'The export button does nothing on Firefox 120.', priority: 'high' },
  { title: 'Add dark mode support',        description: 'Please add a dark mode toggle to the settings page.', priority: 'low' },
  { title: 'Email notifications delayed',  description: 'Ticket update emails arrive 2–3 hours late.', priority: 'medium' },
  { title: 'API rate limit too aggressive', description: 'We are hitting 429s on our integration with only 50 req/min.', priority: 'high' },
];

const fill = (str, slug) => str.replace(/{slug}/g, slug);

const seed = async () => {
  await mongoose.connect(mongo.uri);
  console.log('Connected to MongoDB');

  // ── clean previous seed data ──────────────────────────────────────────────
  const slugs = TENANTS.map((t) => t.slug);
  const existingTenants = await Tenant.find({ slug: { $in: slugs } }).lean();
  const tenantIds = existingTenants.map((t) => t._id);

  await Promise.all([
    Comment.deleteMany({ tenantId: { $in: tenantIds } }),
    Ticket.deleteMany({ tenantId: { $in: tenantIds } }),
    User.deleteMany({ tenantId: { $in: tenantIds } }),
    Tenant.deleteMany({ slug: { $in: slugs } }),
  ]);
  console.log('Cleared previous seed data');

  // ── create tenants ────────────────────────────────────────────────────────
  const tenants = await Tenant.insertMany(TENANTS);
  console.log(`Created ${tenants.length} tenants`);

  for (const tenant of tenants) {
    // ── users ───────────────────────────────────────────────────────────────
    const userDocs = await Promise.all(
      USERS_TEMPLATE.map(async (tmpl) => {
        const hashed = await bcrypt.hash(tmpl.password, 12);
        return {
          name:     tmpl.name,
          email:    fill(tmpl.email, tenant.slug),
          password: hashed,
          role:     tmpl.role,
          tenantId: tenant._id,
        };
      })
    );
    const users = await User.insertMany(userDocs);
    const admin    = users.find((u) => u.role === 'admin');
    const agent    = users.find((u) => u.role === 'agent');
    const user     = users.find((u) => u.role === 'customer');
    console.log(`  [${tenant.slug}] created users: ${users.map((u) => u.email).join(', ')}`);

    // ── tickets ──────────────────────────────────────────────────────────────
    const statuses   = ['open', 'in_progress', 'resolved', 'closed', 'open'];
    const assignees  = [null, agent._id, agent._id, agent._id, null];

    const ticketDocs = TICKETS_TEMPLATE.map((tmpl, i) => ({
      ...tmpl,
      status:     statuses[i],
      createdBy:  user._id,
      assignedTo: assignees[i],
      tenantId:   tenant._id,
      resolvedAt: statuses[i] === 'resolved' ? new Date() : null,
      closedAt:   statuses[i] === 'closed'   ? new Date() : null,
    }));

    const tickets = await Ticket.insertMany(ticketDocs);
    console.log(`  [${tenant.slug}] created ${tickets.length} tickets`);

    // ── comments on first ticket ─────────────────────────────────────────────
    const firstTicket = tickets[0];
    await Comment.insertMany([
      {
        ticketId:   firstTicket._id,
        author:     user._id,
        body:       'I tried clearing my cache but still getting the 401.',
        isInternal: false,
        tenantId:   tenant._id,
      },
      {
        ticketId:   firstTicket._id,
        author:     agent._id,
        body:       'Looking into this — could be a JWT expiry issue on our side.',
        isInternal: false,
        tenantId:   tenant._id,
      },
      {
        ticketId:   firstTicket._id,
        author:     admin._id,
        body:       'Internal note: deploy #482 may have rotated the signing key.',
        isInternal: true,
        tenantId:   tenant._id,
      },
    ]);
    console.log(`  [${tenant.slug}] added comments to ticket: "${firstTicket.title}"`);
  }

  console.log('\nSeed complete ✓');
  console.log('\nTest credentials (password: Password1!):');
  for (const t of TENANTS) {
    console.log(`\n  Tenant: ${t.slug}  (X-Tenant-Slug: ${t.slug})`);
    for (const u of USERS_TEMPLATE) {
      console.log(`    ${u.role.padEnd(10)}  ${fill(u.email, t.slug)}`);
    }
  }

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
