# DeskFlow Backend

A multi-tenant SaaS helpdesk backend built with Node.js, Express, MongoDB, Redis, Kafka, and Socket.IO.

---

## Architecture

```
Client (Next.js BFF)
      │  Bearer token (HTTP-only cookie managed by Next.js)
      ▼
Express REST API (:3000)
      │
      ├── MongoDB  – primary data store (multi-tenant via tenantId)
      ├── Redis    – HTTP response caching (tenant-scoped keys)
      ├── Kafka    – async event streaming (audit, notifications)
      └── Socket.IO – real-time push to connected clients
```

### Multi-Tenancy

Every database document carries a `tenantId` field (via `tenantPlugin`).  
Tenant identity is resolved server-side from the `X-Tenant-Slug` request header or the subdomain of the `Host` header. Tenant IDs in request bodies are **never trusted**.  
On every authenticated request the JWT's embedded `tenantId` is verified against `req.tenant._id`; a mismatch returns `403`.

### Authentication Flow

1. **Company Registration** – `POST /api/v1/auth/register` creates a new Tenant and its first Admin atomically.
2. **Login** – `POST /api/v1/auth/login` (with `X-Tenant-Slug`) returns a short-lived access token (15 m) and a UUID refresh token (7 d).
3. **Next.js BFF** – The frontend stores tokens in HTTP-only cookies, forwards requests to this API as `Authorization: Bearer <access>`.
4. **Refresh** – `POST /api/v1/auth/refresh` rotates both tokens; the old refresh token is immediately revoked.
5. **Logout** – deletes the refresh token; the access token expires naturally.

---

## Roles and Permissions

| Action | admin | agent | customer |
|--------|:-----:|:-----:|:--------:|
| View all tenant tickets | ✓ | ✓ | ✗ (own only) |
| Create tickets | ✓ | ✓ | ✓ |
| Update tickets (title/description/priority/tags) | ✓ | ✓ | ✓ (own only) |
| Change ticket status | ✓ | ✓ | ✗ |
| Assign tickets | ✓ | ✓ | ✗ |
| View internal notes | ✓ | ✓ | ✗ |
| Post internal notes | ✓ | ✓ | ✗ |
| View dashboard statistics | ✓ | ✓ | ✗ |
| Manage users (list, role, activate) | ✓ | ✗ | ✗ |

---

## API Endpoints

All routes are prefixed `/api/v1`.

### Public

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/plans` | Pricing plans (ISR-compatible, 120 s cache) |
| `POST` | `/auth/register` | Company + first admin registration |
| `POST` | `/auth/login` | Login (requires `X-Tenant-Slug`) |
| `POST` | `/auth/refresh` | Rotate access + refresh tokens |
| `POST` | `/auth/logout` | Revoke refresh token |

### Authenticated (`Authorization: Bearer <token>` + `X-Tenant-Slug`)

| Method | Path | Roles | Description |
|--------|------|-------|-------------|
| `GET` | `/auth/me` | all | Current user (full profile) |
| `POST` | `/auth/logout-all` | all | Revoke all sessions |
| `POST` | `/auth/users` | admin | Add agent/customer to tenant |
| `GET` | `/tickets` | all | List tickets (role-filtered); `?status=&priority=&search=&page=&limit=&assignedTo=` |
| `POST` | `/tickets` | all | Create ticket |
| `GET` | `/tickets/:id` | all | Ticket detail |
| `PATCH` | `/tickets/:id` | all | Update ticket (customers: own, no status) |
| `PATCH` | `/tickets/:id/status` | admin, agent | Status transition |
| `PATCH` | `/tickets/:id/assign` | admin, agent | Assign to agent |
| `DELETE` | `/tickets/:id` | admin | Delete ticket |
| `GET` | `/tickets/:id/comments` | all | List comments (internal notes hidden from customers) |
| `POST` | `/tickets/:id/comments` | all | Add comment / internal note |
| `DELETE` | `/tickets/:id/comments/:commentId` | all (own), admin | Delete comment |
| `GET` | `/stats` | admin, agent | Dashboard stats |
| `GET` | `/users` | admin, agent | List tenant users |
| `GET` | `/users/:id` | admin, agent | User profile |
| `PATCH` | `/users/:id` | admin | Update user name |
| `PATCH` | `/users/:id/role` | admin | Change role (not self, not last admin) |
| `PATCH` | `/users/:id/deactivate` | admin | Deactivate user |
| `PATCH` | `/users/:id/activate` | admin | Activate user |

### Ticket Status Machine

```
open ──► in_progress ──► resolved ──► closed
 ▲             │              │
 └─────────────┘              │
 ▲────────────────────────────┘
```

Invalid transitions return **HTTP 409 Conflict**.

---

## Socket.IO Events

Connect with: `io('http://localhost:3000', { auth: { token: '<access_token>' } })`

The server automatically joins the socket to the tenant room (`tenant:<tenantId>`).

### Server → Client

| Event | Payload |
|-------|---------|
| `ticket:created` | `{ ticket, _at }` |
| `ticket:updated` | `{ ticketId, changes, _at }` |
| `ticket:status_changed` | `{ ticketId, from, to, actorId, tenantId, _at }` |
| `ticket:assigned` | `{ ticketId, assignedTo, actorId, tenantId, _at }` |
| `comment:added` | `{ ticketId, commentId, actorId, tenantId, _at }` (public comments only) |
| `presence:update` | `{ onlineUsers }` |

### Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `ticket:subscribe` | `ticketId` | Join ticket room (access-checked; customers only own tickets) |
| `ticket:unsubscribe` | `ticketId` | Leave ticket room |
| `presence:get` | — | Request current online list |

---

## Installation

```bash
# 1. Clone and install
git clone <repo>
cd deskflow
npm install

# 2. Configure backend environment
cd backend
cp .env.example .env
# Edit .env — set MONGO_URI, JWT secrets, FRONTEND_URL

# 3. Start infrastructure (optional — app degrades gracefully)
cd ..
docker compose up -d

# 4. Seed database with test data
npm run seed

# 5. Start development server
npm run dev
```

---

## Environment Variables

See [`.env.example`](.env.example) for all available variables and descriptions.

**Required:**

| Variable | Description |
|----------|-------------|
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens |

**Optional (with defaults):**

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | HTTP listen port |
| `FRONTEND_URL` | `http://localhost:3001` | Allowed CORS origin |
| `REDIS_HOST` | `localhost` | Redis host |
| `CACHE_TTL` | `300` | Redis cache TTL in seconds |
| `KAFKA_BROKERS` | `localhost:9092` | Kafka broker list |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh token lifetime |

---

## Docker Compose

The `docker-compose.yml` starts MongoDB 7, Redis 7, and Kafka (Confluent) with Zookeeper.

```bash
docker compose up -d        # Start all services
docker compose down         # Stop (keep data)
docker compose down -v      # Stop and remove volumes
```

---

## Testing

Tests use Jest + Supertest + `mongodb-memory-server` (no external services required).

```bash
npm test                   # Run all tests
npm run test:coverage      # With coverage report
```

Test suites:
- `tests/auth.test.js` — registration, login, token rotation, logout, me endpoint
- `tests/tickets.test.js` — CRUD, filtering, search, pagination, status transitions, authorization, internal notes
- `tests/tenancy.test.js` — cross-tenant isolation, JWT mismatch rejection

---

## Seed Credentials

After `npm run seed`, the following accounts are available:

| Tenant | X-Tenant-Slug | Email | Role | Password |
|--------|--------------|-------|------|----------|
| Acme Corp | `acme` | `admin@acme.com` | admin | `Password1!` |
| Acme Corp | `acme` | `agent@acme.com` | agent | `Password1!` |
| Acme Corp | `acme` | `customer@acme.com` | customer | `Password1!` |
| Globex Inc | `globex` | `admin@globex.com` | admin | `Password1!` |
| Globex Inc | `globex` | `agent@globex.com` | agent | `Password1!` |
| Globex Inc | `globex` | `customer@globex.com` | customer | `Password1!` |

---

## Frontend Integration (Next.js BFF)

The recommended pattern is a **Backend-for-Frontend** in Next.js:

1. Next.js route handlers (`/app/api/auth/login/route.ts`) proxy requests to this Express API.
2. On successful login the Next.js handler stores the access and refresh tokens in **HTTP-only, Secure, SameSite=Strict** cookies — tokens never reach browser JavaScript.
3. All subsequent API calls add `Authorization: Bearer <access>` from the cookie before forwarding to Express.
4. The refresh route handler rotates tokens transparently before the access token expires.

```typescript
// Example: app/api/auth/login/route.ts
export async function POST(req: Request) {
  const body = await req.json();
  const tenantSlug = req.headers.get('x-tenant-slug') ?? '';

  const upstream = await fetch(`${process.env.API_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Tenant-Slug': tenantSlug },
    body: JSON.stringify(body),
  });

  const data = await upstream.json();
  if (!upstream.ok) return Response.json(data, { status: upstream.status });

  const response = Response.json({ status: 'success' });
  response.headers.set('Set-Cookie',
    `accessToken=${data.data.accessToken}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=900`
  );
  // Store refreshToken in a separate HttpOnly cookie
  return response;
}
```

---

## Security Highlights

- JWT tenant mismatch check on every authenticated request
- Refresh token rotation — each token is single-use; reuse returns 401
- Role enforcement at service layer (not only middleware)
- Customers cannot see other customers' tickets or comments
- Last active admin cannot be demoted or deactivated
- Admins cannot change their own role
- CastError (invalid ObjectId) returns 400, not 500
- Duplicate-key errors return 409, not 500
- Stack traces never exposed in production (`NODE_ENV=production`)
- CORS restricted to `FRONTEND_URL` in production
- Socket.IO uses same CORS policy; ticket subscription is access-checked

---

## Kafka Topics

| Topic | Trigger |
|-------|---------|
| `ticket.created` | New ticket created |
| `ticket.updated` | Ticket fields changed |
| `ticket.status_changed` | Status transition |
| `ticket.assigned` | Agent assigned |
| `ticket.deleted` | Ticket deleted |
| `comment.added` | Comment or internal note added |

Kafka is optional — the application degrades gracefully when brokers are unavailable.
