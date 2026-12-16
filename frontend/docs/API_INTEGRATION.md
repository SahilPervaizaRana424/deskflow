# API Integration Reference

Backend base URL: `BACKEND_URL` (server-side only)  
All authenticated endpoints require `Authorization: Bearer <accessToken>` header.  
Most endpoints require `X-Tenant-Slug: <slug>` header (exceptions noted).

---

## Authentication

### POST /api/v1/auth/register
Company + first admin registration (public, no X-Tenant-Slug needed).

**Body:**
```json
{
  "companyName": "string (2–100)",
  "companySlug": "string (2–50, lowercase, alphanumeric + hyphens)",
  "name": "string (2–80)",
  "email": "string (email)",
  "password": "string (8–128)"
}
```
**Response 201:**
```json
{ "status": "success", "data": { "tenant": {...}, "user": {...} } }
```
**Errors:** 409 (slug taken), 409 (email taken), 400 (validation)

---

### POST /api/v1/auth/login
Requires `X-Tenant-Slug` header.

**Body:**
```json
{ "email": "string", "password": "string" }
```
**Response 200:**
```json
{ "status": "success", "data": { "user": {...}, "accessToken": "JWT", "refreshToken": "UUID" } }
```
**Errors:** 401 (invalid credentials), 404 (tenant not found), 429 (rate limited)

---

### POST /api/v1/auth/refresh
No `X-Tenant-Slug` needed.

**Body:**
```json
{ "refreshToken": "UUID" }
```
**Response 200:**
```json
{ "status": "success", "data": { "accessToken": "JWT", "refreshToken": "UUID" } }
```
**Errors:** 401 (invalid/expired token)

---

### POST /api/v1/auth/logout
No `X-Tenant-Slug` needed.

**Body:**
```json
{ "refreshToken": "UUID" }
```
**Response 200:**
```json
{ "status": "success", "message": "Logged out successfully" }
```

---

### GET /api/v1/auth/me
Requires `X-Tenant-Slug` + Bearer token.

**Response 200:**
```json
{ "status": "success", "data": { "user": { "_id", "name", "email", "role", "isActive", "tenantId", "createdAt", "updatedAt" } } }
```

---

## Plans (public)

### GET /api/v1/plans
No auth required.

**Response 200:**
```json
{ "status": "success", "data": { "plans": [ { "id", "name", "price", "billingPeriod", "features", "limits" } ] } }
```
Cache-Control: `public, s-maxage=120, stale-while-revalidate=60`

---

## Tickets
All require `X-Tenant-Slug` + Bearer token.

### GET /api/v1/tickets
**Query params:** `status`, `priority`, `assignedTo`, `search`, `page` (default 1), `limit` (default 20, max 100)

**Roles:** All authenticated. Customers see only their own tickets.

**Response 200:**
```json
{ "status": "success", "data": { "tickets": [...], "pagination": { "page", "limit", "total", "totalPages" } } }
```

---

### POST /api/v1/tickets
**Roles:** All authenticated.

**Body:**
```json
{ "title": "string (3–200)", "description": "string (10+)", "priority": "low|medium|high|urgent", "tags": ["string"] }
```
**Response 201:**
```json
{ "status": "success", "data": { "ticket": {...} } }
```

---

### GET /api/v1/tickets/:id
**Roles:** All authenticated. Customers only access their own.

**Response 200:**
```json
{ "status": "success", "data": { "ticket": { populated createdBy, assignedTo } } }
```
**Errors:** 404 (not found or customer unauthorized)

---

### PATCH /api/v1/tickets/:id
**Roles:** All. Customers cannot change `status` or `assignedTo`.

**Body (at least one):** `title`, `description`, `priority`, `tags`, `status`

**Errors:** 409 (invalid status transition), 403 (customer changing restricted fields)

---

### PATCH /api/v1/tickets/:id/status
**Roles:** admin, agent only.

**Body:**
```json
{ "status": "open|in_progress|resolved|closed" }
```
**Errors:** 409 (invalid transition)

**Status transitions:**
- open → in_progress, closed
- in_progress → resolved, open
- resolved → closed, open
- closed → open

---

### PATCH /api/v1/tickets/:id/assign
**Roles:** admin, agent only.

**Body:**
```json
{ "agentId": "ObjectId or null" }
```

---

### DELETE /api/v1/tickets/:id
**Roles:** admin only. Response 204.

---

## Comments
All require `X-Tenant-Slug` + Bearer token.

### GET /api/v1/tickets/:ticketId/comments
**Response 200:**
```json
{ "status": "success", "data": { "comments": [...] } }
```
Customers do NOT see `isInternal: true` comments (filtered by service).

---

### POST /api/v1/tickets/:ticketId/comments
**Body:**
```json
{ "body": "string (1+)", "isInternal": false }
```
**Response 201:**
```json
{ "status": "success", "data": { "comment": {...} } }
```
Customers cannot post internal notes (enforced by backend).

---

### DELETE /api/v1/tickets/:ticketId/comments/:commentId
Response 204.

---

## Users
All require `X-Tenant-Slug` + Bearer token.

### GET /api/v1/users
**Roles:** admin, agent. Query: `page`, `limit`, `role`, `search`

**Response 200:**
```json
{ "status": "success", "data": { "users": [...], "pagination": {...} } }
```

---

### PATCH /api/v1/users/:id/role
**Roles:** admin only.

**Body:**
```json
{ "role": "admin|agent|customer" }
```
**Response 200:**
```json
{ "status": "success", "data": { "user": {...} } }
```

---

## Stats
Requires `X-Tenant-Slug` + Bearer token.

### GET /api/v1/stats
**Roles:** admin, agent only.

**Response 200:**
```json
{
  "status": "success",
  "data": {
    "tickets": { "total": N, "byStatus": { "open", "in_progress", "resolved", "closed" }, "byPriority": {...} },
    "recentTickets": [...],
    "agents": { "topByOpenTickets": [...] },
    "users": { "total": N }
  }
}
```

---

## Socket.IO Events

**Authentication:** Pass `accessToken` in `socket.handshake.auth.token`

### Emitted by client:
| Event | Payload | Description |
|---|---|---|
| `ticket:subscribe` | `ticketId: string` | Subscribe to ticket room (enforces ownership for customers) |
| `ticket:unsubscribe` | `ticketId: string` | Leave ticket room |
| `presence:get` | — | Request current online users |

### Received by client:
| Event | Payload | Description |
|---|---|---|
| `ticket:created` | `{ ticket, _at }` | New ticket created in tenant |
| `ticket:updated` | `{ ticketId, changes, _at }` | Ticket fields updated |
| `ticket:status_changed` | `{ ticketId, from, to, actorId, tenantId, _at }` | Status changed |
| `ticket:assigned` | `{ ticketId, assignedTo, actorId, tenantId, _at }` | Ticket assigned |
| `ticket:subscribe:error` | `{ ticketId, message }` | Subscription denied |
| `presence:update` | `{ onlineUsers, _at }` | Online users changed |
| `presence:list` | `{ onlineUsers }` | Response to presence:get |
