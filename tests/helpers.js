const Tenant = require('../src/models/Tenant');
const User   = require('../src/models/User');
const Ticket = require('../src/models/Ticket');
const Comment = require('../src/models/Comment');
const RefreshToken = require('../src/models/RefreshToken');

const cleanDb = async () => {
  await Promise.all([
    Tenant.deleteMany({}),
    User.deleteMany({}),
    Ticket.deleteMany({}),
    Comment.deleteMany({}),
    RefreshToken.deleteMany({}),
  ]);
};

const createTenant = async (overrides = {}) => {
  return Tenant.create({
    name: 'Test Company',
    slug: 'testco',
    ...overrides,
  });
};

const createUser = async (tenant, overrides = {}) => {
  // Do NOT pre-hash — the User model's pre-save hook handles hashing
  return User.create({
    name: 'Test User',
    email: `user_${Date.now()}@test.com`,
    password: 'Password1!',
    role: 'customer',
    tenantId: tenant._id,
    ...overrides,
  });
};

module.exports = { cleanDb, createTenant, createUser };
