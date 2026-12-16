# DeskFlow Backend Audit

## Existing Functionality

### Infrastructure
- Express.js REST API on port 3000
- MongoDB + Mongoose ORM with multi-tenant isolation via `tenantPlugin`
- Redis caching (ioredis) with tenant-scoped cache keys
- Apache Kafka producers/consumers for async event processing
- Socket.IO real-time events with JWT auth and tenant rooms
- JWT access + refresh token auth (access: 15m, refresh: 7d)
- Helmet, compression, rate limiting on login

### Models
- `Tenant` – name, slug, plan, isActive, settings
- `User` – name, email, password, role (admin/agent/**user**), isActive, tenantId
- `Ticket` – title, description, status, priority, createdBy, assignedTo, tags, tenantId
- `Comment` – ticketId, author, body, isInternal, tenantId
- `RefreshToken` – token, userId, tenantId, expiresAt (auto-TTL index)
- `AuditLog`, `ProcessedEvent` – audit trail, Kafka idempotency

### Routes (all under `/api/v1`)
- `GET /health` – health check
- `POST /auth/register` – user registration (requires existing tenant)
- `POST /auth/login` – login, returns tokens in JSON body
- `POST /auth/refresh` – token refresh (no rotation)
- `POST /auth/logout` – token revocation
- `POST /auth/logout-all` – revoke all user tokens
- `GET /auth/me` – returns minimal JWT payload, not full user record
- `GET /tickets` – list (no role filtering, no text search)
- `POST /tickets` – create
- `GET /tickets/:id` – detail (no customer ownership check)
- `PATCH /tickets/:id` – update (admin/agent only – customers blocked entirely)
- `PATCH /tickets/:id/status` – status change (no role check)
- `PATCH /tickets/:id/assign` – assign (admin/agent only)
- `DELETE /tickets/:id` – delete (admin only)
- `GET /tickets/:id/comments` – list comments
- `POST /tickets/:id/comments` – add comment
- `DELETE /tickets/:id/comments/:commentId` – delete comment
- `GET /users` – list users (no auth restriction – any authenticated user)
- `GET /users/:id` – get user
- `PATCH /users/:id` – update user (admin only)
- `PATCH /users/:id/role` – change role (admin only)
- `PATCH /users/:id/deactivate` – deactivate (admin only)
- `PATCH /users/:id/activate` – activate (admin only)
- `GET /stats` – dashboard stats (admin/agent only, cached)
- `GET /audit` – audit logs (admin only)
- `GET /tenants` – tenant management (admin only, super-admin level)

### Services
- `auth.service` – register, login, refresh, logout, logoutAll
- `ticket.service` – CRUD, status change, assign
- `comment.service` – add, list, delete comments
- `user.service` – list, get, update, changeRole, deactivate, activate
- `tenant.service` – list, get, update tenants
- `cache.service` – get, set, del, delByPattern, tenantKey
- `event.service` – Kafka producer

---

## Missing Functionality

1. **Company Registration** – No `POST /auth/register` that creates tenant + admin atomically
2. **Plans endpoint** – `GET /api/v1/plans` does not exist
3. **Text search on tickets** – No `search` query param support
4. **Role-based ticket filtering** – Customers see ALL tenant tickets instead of only their own
5. **Refresh token rotation** – Old token not revoked on refresh; reuse is possible
6. **Full user profile in /me** – Returns raw JWT fields, not DB user record
7. **Customer access to own tickets** – Customers blocked from `PATCH /tickets/:id` entirely
8. **Status update via PATCH /tickets/:id** – No `status` field support in combined PATCH

---

## Security Vulnerabilities

1. **JWT/tenant mismatch not checked** – Authenticated user's `tenantId` not verified against `req.tenant._id`; a user from Tenant A can present a valid token while sending `X-Tenant-Slug: tenant-b` and query that tenant's data
2. **Customer sees all tenant tickets** – `listTickets` has no customer filtering; customers can browse all tickets
3. **Customer accesses any ticket detail** – `getTicketById` has no ownership check for customers
4. **Customer accesses any ticket's comments** – `listComments` calls `getTicketById` but that doesn't check customer ownership
5. **Role assignable at registration** – `registerSchema` accepts `role: 'admin'`; anyone can self-elevate to admin
6. **Refresh token reuse** – `refresh` service does not invalidate the used token; it can be reused
7. **Status changes by customers** – `PATCH /tickets/:id/status` has no role check; any authenticated user can change any ticket status
8. **Socket ticket:subscribe no access check** – Any tenant member can subscribe to any ticket room, including other customers' tickets
9. **Previous status bug in changeStatus** – `ticket.status` is set to `newStatus` before the Kafka/Socket event reads it, so `from` = new status not old status
10. **CORS wildcard** – `app.use(cors())` with no origin restriction; Socket.IO CORS also `*`
11. **User list publicly browsable** – `GET /users` accessible to any authenticated user, including customers
12. **Internal notes filter uses wrong role** – `comment.service` checks `user.role === 'user'` instead of `customer`

---

## API Contract Mismatches

1. `role: 'user'` throughout – assignment requires `customer`
2. `POST /auth/register` doesn't create a company (tenant + admin)
3. `GET /auth/me` returns `{id, tenantId, role}` not full user object
4. Invalid status transitions return **422** – assignment requires **409**
5. No `GET /api/v1/plans` endpoint
6. Ticket list `pagination` envelope key missing – returns `{tickets, total, page, limit}` not `{tickets, pagination: {...}}`
7. Stats `byStatus` exists but `recentTickets` key uses different name in response than spec

---

## Files That Need Modification

| File | Changes |
|------|---------|
| `src/models/User.js` | `user` → `customer` in role enum |
| `src/validators/auth.schema.js` | Add company register schema; prevent role elevation; `user` → `customer` |
| `src/validators/user.schema.js` | `user` → `customer` in role enum |
| `src/validators/ticket.schema.js` | Add `status` to `updateTicketSchema` |
| `src/services/auth.service.js` | Add `registerCompany`; fix refresh rotation; fix `me` to return DB user |
| `src/services/ticket.service.js` | Fix previous-status bug; fix 409; add search; add customer filtering |
| `src/services/comment.service.js` | Fix `user` → `customer`; add customer ticket ownership check |
| `src/services/user.service.js` | Prevent self-role change; prevent last-admin removal |
| `src/controllers/auth.controller.js` | Add `registerCompany` handler; fix `me` |
| `src/controllers/ticket.controller.js` | Pass `req.user` to `listTickets`, `getTicketById` |
| `src/controllers/stats.controller.js` | Align response to spec format |
| `src/routes/auth.routes.js` | Add company register route (no tenant middleware) |
| `src/routes/ticket.routes.js` | Fix customer access; add combined PATCH with status |
| `src/routes/user.routes.js` | Restrict `GET /users` to admin/agent |
| `src/routes/index.js` | Add plans route |
| `src/middleware/auth.js` | Add tenant/JWT mismatch validation |
| `src/app.js` | Fix CORS configuration |
| `src/sockets/index.js` | Fix CORS; fix ticket:subscribe ownership check |
| `src/config/env.js` | Add `FRONTEND_URL` |
| `scripts/seed.js` | `user` → `customer` |

---

## New Files That Need Creation

| File | Purpose |
|------|---------|
| `src/config/plans.js` | Centralized pricing plan definitions |
| `src/controllers/plans.controller.js` | Plans endpoint handler |
| `src/routes/plans.routes.js` | Plans routes (public, no auth) |
| `tests/setup.js` | Jest test setup |
| `tests/auth.test.js` | Auth endpoint tests |
| `tests/tickets.test.js` | Ticket endpoint tests |
| `tests/comments.test.js` | Comments tests |
| `tests/users.test.js` | User management tests |
| `tests/tenancy.test.js` | Multi-tenancy isolation tests |
| `jest.config.js` | Jest configuration |

---

## Implementation Plan

1. Rename `user` → `customer` in models, validators, services, seed
2. Fix company registration (atomic tenant + admin creation)
3. Fix JWT/tenant mismatch check in auth middleware
4. Fix ticket service: previous-status capture, 409 for invalid transitions, customer filtering, text search
5. Fix comment service: customer ownership check
6. Fix auth service: refresh token rotation, `registerCompany`, improved `me`
7. Add plans endpoint
8. Fix ticket routes: customer can create/view/comment on own tickets; combined PATCH with status
9. Fix user routes: restrict list to admin/agent
10. Fix CORS and Socket.IO config
11. Fix Socket.IO ticket:subscribe with ownership check
12. Align stats response format
13. Fix user management (self-role, last-admin guards)
14. Add automated tests
15. Update Postman collection, README, .env.example
