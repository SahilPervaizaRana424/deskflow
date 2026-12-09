# DeskFlow

A production-ready multi-tenant helpdesk backend built with Node.js, Express, MongoDB, Redis, Kafka, and Socket.IO.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     HTTP / WebSocket                     │
├─────────────────────────────────────────────────────────┤
│  Express API  │  Socket.IO (real-time presence + events) │
├─────────────────────────────────────────────────────────┤
│  Auth (JWT)  │  RBAC  │  Tenant Context  │  Rate Limit  │
├─────────────────────────────────────────────────────────┤
│        Controllers → Services → Mongoose Models          │
├──────────────┬──────────────┬──────────────────────────┤
│   MongoDB    │    Redis      │        Kafka              │
│  (primary)   │  (caching)   │  (audit + notifications)  │
└──────────────┴──────────────┴──────────────────────────┘
```

## Features

| Area | Details |
|---|---|
| **Multi-tenancy** | Every resource is scoped to a tenant via `X-Tenant-Slug` header or subdomain |
| **Auth** | JWT access tokens (15 min) + refresh tokens (7 days), stored refresh token revocation |
| **RBAC** | Three roles: `admin`, `agent`, `user` — enforced per route |
| **Tickets** | Full CRUD, priority, tags, assignment, state-machine status transitions |
| **Comments** | Public replies and internal agent-only notes |
| **Caching** | Redis response caching with tenant-scoped keys; auto-invalidated on mutations |
| **Events** | Kafka publishes on every ticket/comment mutation — decouples audit and notifications |
| **Audit Logs** | Idempotent consumer writes a full audit trail to MongoDB |
| **Real-time** | Socket.IO broadcasts ticket events and agent presence per tenant |
| **Health** | `/api/v1/health` checks DB, Redis, and Kafka liveness |

## Quick start

### 1. Start infrastructure

```bash
docker compose up -d
```

Starts MongoDB, Redis, Zookeeper, and Kafka.

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env — set strong JWT secrets
```

### 3. Install and seed

```bash
npm install
npm run seed      # creates 2 tenants, users, and sample tickets
```

### 4. Run

```bash
npm run dev                    # API server (nodemon)
npm run consumer:audit         # audit log consumer (separate terminal)
npm run consumer:notification  # notification consumer (separate terminal)
```

Production:
```bash
npm start
```

## Seed credentials

Password for all seed users: `Password1!`

| Tenant slug | Role | Email |
|---|---|---|
| `acme` | admin | admin@acme.com |
| `acme` | agent | agent@acme.com |
| `acme` | user  | user@acme.com |
| `globex` | admin | admin@globex.com |
| `globex` | agent | agent@globex.com |
| `globex` | user  | user@globex.com |

## API

All routes are under `/api/v1`. Authenticated routes require:

```
Authorization: Bearer <access-token>
X-Tenant-Slug: <tenant-slug>
```

### Auth

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | — | Register a new user |
| POST | `/auth/login` | — | Login, returns access + refresh token |
| POST | `/auth/refresh` | — | Exchange refresh token for new access token |
| POST | `/auth/logout` | — | Revoke a refresh token |
| POST | `/auth/logout-all` | user | Revoke all refresh tokens |
| GET  | `/auth/me` | user | Current user info |

### Tickets

| Method | Route | Auth | Description |
|---|---|---|---|
| GET    | `/tickets` | user | List tickets (filter: status, priority, assignedTo, page, limit) |
| POST   | `/tickets` | user | Create a ticket |
| GET    | `/tickets/:id` | user | Get one ticket |
| PATCH  | `/tickets/:id` | agent/admin | Update title, description, priority, tags |
| PATCH  | `/tickets/:id/status` | user | Transition status (enforces state machine) |
| PATCH  | `/tickets/:id/assign` | agent/admin | Assign to an agent |
| DELETE | `/tickets/:id` | admin | Delete a ticket |

### Ticket status transitions

```
open  →  in_progress  →  resolved  →  closed
open  →  closed
resolved  →  open
closed    →  open
```

### Comments

| Method | Route | Auth | Description |
|---|---|---|---|
| GET    | `/tickets/:id/comments` | user | List comments (internal notes hidden from users) |
| POST   | `/tickets/:id/comments` | user | Add a comment or internal note |
| DELETE | `/tickets/:id/comments/:cid` | user | Delete own comment (admin: any) |

### Users

| Method | Route | Auth | Description |
|---|---|---|---|
| GET   | `/users` | user | List users (filter: role, isActive, page, limit) |
| GET   | `/users/:id` | user | Get one user |
| PATCH | `/users/:id` | admin | Update name |
| PATCH | `/users/:id/role` | admin | Change role |
| PATCH | `/users/:id/deactivate` | admin | Deactivate user |
| PATCH | `/users/:id/activate` | admin | Reactivate user |

### Stats

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/stats` | agent/admin | Ticket counts by status/priority, top agents, recent tickets |

### Audit

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/audit` | admin | Audit log (filter: resourceType, resourceId, page, limit) |

### Tenants

| Method | Route | Auth | Description |
|---|---|---|---|
| GET    | `/tenants` | admin | List all tenants |
| POST   | `/tenants` | admin | Create a tenant |
| GET    | `/tenants/:id` | admin | Get one tenant |
| PATCH  | `/tenants/:id` | admin | Update tenant |
| DELETE | `/tenants/:id` | admin | Deactivate tenant |

### Health

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/health` | — | DB, Redis, Kafka status |

## WebSocket

Connect with a valid JWT:

```js
const socket = io('http://localhost:3000', {
  auth: { token: '<access-token>' }
});
```

### Events from server

| Event | Payload | Description |
|---|---|---|
| `ticket:created` | `{ ticket }` | New ticket in tenant |
| `ticket:updated` | `{ ticketId, changes }` | Ticket fields changed |
| `ticket:status_changed` | `{ ticketId, from, to }` | Status transition |
| `ticket:assigned` | `{ ticketId, assignedTo }` | Assignment changed |
| `comment:added` | `{ ticketId, commentId, actorId }` | Public comment added |
| `presence:update` | `{ onlineUsers }` | Agent joined or left |

### Events to server

| Event | Payload | Description |
|---|---|---|
| `presence:get` | — | Request current online list |
| `ticket:subscribe` | `ticketId` | Join a ticket room |
| `ticket:unsubscribe` | `ticketId` | Leave a ticket room |

Browser test page: `http://localhost:3000/socket-test.html`

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `NODE_ENV` | `development` | `development` or `production` |
| `MONGO_URI` | — | MongoDB connection string |
| `JWT_ACCESS_SECRET` | — | Access token signing secret |
| `JWT_REFRESH_SECRET` | — | Refresh token signing secret |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh token lifetime |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_PASSWORD` | — | Redis password |
| `KAFKA_BROKERS` | `localhost:9092` | Comma-separated Kafka brokers |
| `KAFKA_CLIENT_ID` | `deskflow` | Kafka producer client ID |
| `KAFKA_GROUP_ID` | `deskflow-group` | Consumer group base name |
| `LOGIN_RATE_LIMIT_WINDOW_MS` | `900000` | Rate limit window (ms) |
| `LOGIN_RATE_LIMIT_MAX` | `10` | Max login attempts per window |
| `CACHE_TTL` | `300` | Default Redis cache TTL (seconds) |

## Project structure

```
src/
├── config/          # db, redis, kafka, env
├── controllers/     # HTTP request handlers
├── middleware/      # auth, rbac, tenantContext, cache, validate, rateLimiter
├── models/          # Mongoose schemas
├── plugins/         # tenantPlugin (auto-scopes all models)
├── routes/          # Express routers
├── services/        # Business logic
├── sockets/         # Socket.IO init, emitter, presence
└── utils/           # AppError, logger, statusFlow
consumers/           # Kafka consumers (audit, notification)
scripts/             # seed.js, tenantTest.js
public/              # socket-test.html
docs/                # Postman collection, architecture diagrams
```

## Kafka consumers

```bash
npm run consumer:audit         # writes AuditLog from ticket/comment events
npm run consumer:notification  # sends notifications (stub — add your provider)
```

Both consumers are idempotent via the `ProcessedEvent` model.

## Tenant isolation test

```bash
npm run seed          # seed first
npm run test:tenant   # runs 12 isolation assertions
```

## Postman

Import `docs/DeskFlow.postman_collection.json` into Postman.

Set the `tenantSlug` collection variable then run **Auth → Login** — it auto-populates `accessToken`, `refreshToken`, and `userId` for all subsequent requests.
