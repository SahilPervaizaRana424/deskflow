# DeskFlow Frontend

Professional multi-tenant helpdesk SaaS built with Next.js 15, React 19, TypeScript, and Tailwind CSS 4.

## Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| Next.js | 15 | App Router, SSR/ISR/SSG/CSR, Server Actions |
| React | 19 | UI library |
| TypeScript | 5 | Type safety (strict mode) |
| Tailwind CSS | 4 | Styling |
| TanStack Query | 5 | Server state, caching, optimistic updates |
| Zod | 4 | Form + schema validation |
| React Hook Form | 7 | Form state management |
| Socket.IO Client | 4 | Real-time updates |
| next-themes | — | Dark/light mode |
| Sonner | — | Toast notifications |
| Lucide React | — | Icons |
| Jest + RTL | — | Unit tests |
| Playwright | — | E2E tests |

## Installation

```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local with your backend URL
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `BACKEND_URL` | Yes | Express backend URL (server-side only) |
| `NEXT_PUBLIC_APP_URL` | Yes | Next.js app public URL |
| `NEXT_PUBLIC_SOCKET_URL` | Yes | Socket.IO server URL (browser-reachable) |

Never prefix `BACKEND_URL` with `NEXT_PUBLIC_` — it must remain server-side only.

## Development

```bash
npm run dev       # Start dev server on :3001
npm run lint      # Run ESLint
npm run type-check # TypeScript type check
npm test          # Run Jest unit tests
npm run test:e2e  # Run Playwright E2E tests
```

## Build

```bash
npm run build     # Production build
npm start         # Start production server
```

## Testing

### Unit tests (Jest + React Testing Library)

Located in `src/__tests__/`. Run with:

```bash
npm test
```

Tests cover:
- `TicketStatusBadge` — all 4 statuses rendered correctly
- `TicketPriorityBadge` — all 4 priorities rendered
- `StatsCard` — title, value and number formatting
- `LoginForm` — validation errors and password toggle
- `RegisterForm` — validation, password mismatch, slug validation
- `Sidebar` — role-based navigation visibility
- `useTickets` hook — success and error states with mocked API

### E2E tests (Playwright)

Located in `tests/e2e/`. Requires a running backend + frontend.

```bash
npm run test:e2e
```

Journeys:
1. Customer logs in → creates a ticket → verifies it appears in list
2. Wrong password → error shown → no redirect to dashboard
3. Customer tries to access `/admin/users` → redirected to 403

## Folder Structure

```
src/
├── app/                    # Next.js App Router pages and layouts
│   ├── api/auth/           # BFF authentication route handlers
│   ├── api/proxy/          # Generic BFF proxy for backend calls
│   ├── dashboard/          # SSR dashboard
│   ├── tickets/            # CSR ticket list + detail
│   ├── admin/users/        # Admin-only user management
│   ├── login/              # Login page
│   ├── register/           # Registration page
│   ├── pricing/            # ISR pricing page
│   ├── 403/                # Forbidden page
│   └── not-found.tsx       # 404 page
├── components/
│   ├── ui/                 # Reusable primitives (Button, Input, Badge, etc.)
│   ├── layout/             # Sidebar, Navbar, DashboardShell
│   ├── dashboard/          # StatsCard, RecentTickets
│   ├── tickets/            # TicketTable, TicketForm, CommentsSection, StatusManager
│   └── forms/              # LoginForm, RegisterForm
├── hooks/                  # TanStack Query hooks
├── lib/
│   ├── api/                # Server-side API client + browser client
│   ├── auth/               # Session management (cookies)
│   ├── actions/            # Next.js Server Actions
│   └── socket/             # Socket.IO client + hooks
├── providers/              # QueryProvider, ThemeProvider
├── schemas/                # Zod validation schemas
├── styles/                 # Global CSS (Tailwind v4)
└── types/                  # TypeScript type definitions
```

## Rendering Strategies

See [docs/RENDERING_STRATEGIES.md](docs/RENDERING_STRATEGIES.md) for the full table.

## API Integration

See [docs/API_INTEGRATION.md](docs/API_INTEGRATION.md) for all backend endpoints.

## Authentication Architecture

The frontend uses the **Backend-for-Frontend (BFF)** pattern:

1. Browser sends credentials to `/api/auth/login` (Next.js route handler)
2. Route handler forwards to Express backend
3. Backend returns JWT access token + UUID refresh token
4. Route handler stores both in **HTTP-only cookies** (never accessible to JS)
5. All subsequent API requests go through `/api/proxy/[...path]` which reads cookies server-side and adds Authorization header
6. When the access token expires, the proxy automatically refreshes it using the refresh token

Tokens are **never** stored in localStorage, sessionStorage, or any JS-accessible storage.

## Deployment

### Vercel (Frontend)

1. Connect GitHub repository to Vercel
2. Set root directory to `frontend`
3. Add environment variables:
   - `BACKEND_URL` — your deployed backend URL (e.g., Railway/Render)
   - `NEXT_PUBLIC_APP_URL` — your Vercel deployment URL
   - `NEXT_PUBLIC_SOCKET_URL` — your deployed backend URL

### Backend CORS

Ensure the backend `FRONTEND_URL` environment variable matches your Vercel deployment URL.

### Cookies in production

The session cookies are set with `Secure: true` in production. Both frontend and backend must be served over HTTPS.
