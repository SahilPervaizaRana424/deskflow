/*
  Tenant isolation test — verifies that:
    1. Queries scoped to tenant A never return tenant B's data
    2. The tenantPlugin query helper .byTenant() scopes correctly
    3. Cross-tenant ticket/user lookups return nothing

  Run AFTER seed.js:  node scripts/tenantTest.js
*/
require('../src/config/env');

const mongoose = require('mongoose');
const { mongo } = require('../src/config/env');

const Tenant  = require('../src/models/Tenant');
const User    = require('../src/models/User');
const Ticket  = require('../src/models/Ticket');
const Comment = require('../src/models/Comment');

let passed = 0;
let failed = 0;

const assert = (label, condition) => {
  if (condition) {
    console.log(`  ✓  ${label}`);
    passed++;
  } else {
    console.error(`  ✗  ${label}`);
    failed++;
  }
};

const run = async () => {
  await mongoose.connect(mongo.uri);
  console.log('Connected to MongoDB\n');

  const [acme, globex] = await Promise.all([
    Tenant.findOne({ slug: 'acme' }),
    Tenant.findOne({ slug: 'globex' }),
  ]);

  if (!acme || !globex) {
    console.error('Tenants not found — run `node scripts/seed.js` first');
    process.exit(1);
  }

  console.log('── User isolation ──────────────────────────────');

  const acmeUsers   = await User.find().byTenant(acme._id);
  const globexUsers = await User.find().byTenant(globex._id);

  assert('acme has 3 users',   acmeUsers.length === 3);
  assert('globex has 3 users', globexUsers.length === 3);

  const acmeIds   = new Set(acmeUsers.map((u) => String(u._id)));
  const globexIds = new Set(globexUsers.map((u) => String(u._id)));

  assert(
    'No acme user IDs appear in globex results',
    [...acmeIds].every((id) => !globexIds.has(id))
  );

  // cross-tenant lookup — should return null
  const acmeUser     = acmeUsers[0];
  const crossLookup  = await User.findOne({ _id: acmeUser._id, tenantId: globex._id });
  assert('Cross-tenant user lookup returns null', crossLookup === null);

  console.log('\n── Ticket isolation ────────────────────────────');

  const acmeTickets   = await Ticket.find().byTenant(acme._id);
  const globexTickets = await Ticket.find().byTenant(globex._id);

  assert('acme has 5 tickets',   acmeTickets.length === 5);
  assert('globex has 5 tickets', globexTickets.length === 5);

  const acmeTicketIds  = new Set(acmeTickets.map((t) => String(t._id)));
  const globexTicketIds = new Set(globexTickets.map((t) => String(t._id)));

  assert(
    'No acme ticket IDs appear in globex results',
    [...acmeTicketIds].every((id) => !globexTicketIds.has(id))
  );

  // cross-tenant ticket lookup
  const acmeTicket     = acmeTickets[0];
  const crossTicket    = await Ticket.findOne({ _id: acmeTicket._id, tenantId: globex._id });
  assert('Cross-tenant ticket lookup returns null', crossTicket === null);

  console.log('\n── Comment isolation ───────────────────────────');

  const acmeComments   = await Comment.find().byTenant(acme._id);
  const globexComments = await Comment.find().byTenant(globex._id);

  assert('acme has 3 comments',   acmeComments.length === 3);
  assert('globex has 3 comments', globexComments.length === 3);

  const acmeCommentIds   = new Set(acmeComments.map((c) => String(c._id)));
  const globexCommentIds = new Set(globexComments.map((c) => String(c._id)));

  assert(
    'No acme comment IDs appear in globex results',
    [...acmeCommentIds].every((id) => !globexCommentIds.has(id))
  );

  console.log('\n── Internal comment visibility ─────────────────');

  const internalCount = acmeComments.filter((c) => c.isInternal).length;
  const publicCount   = acmeComments.filter((c) => !c.isInternal).length;

  assert('acme has 1 internal comment', internalCount === 1);
  assert('acme has 2 public comments',  publicCount === 2);

  console.log('\n── tenantPlugin pre-save guard ─────────────────');

  try {
    await new Ticket({
      title:       'Should fail',
      description: 'Missing tenantId',
      createdBy:   acmeUsers[0]._id,
      // tenantId intentionally omitted
    }).save();
    assert('Ticket without tenantId should be rejected', false);
  } catch (err) {
    assert('Ticket without tenantId correctly rejected', true);
  }

  console.log(`\n${'─'.repeat(50)}`);
  console.log(`Result: ${passed} passed, ${failed} failed`);

  if (failed > 0) {
    console.error('\nSome isolation tests FAILED');
    process.exit(1);
  } else {
    console.log('\nAll isolation tests passed ✓');
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Test run failed:', err.message);
  process.exit(1);
});
