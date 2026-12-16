# Rendering Strategies

| Route | Strategy | Why | Server/Client data fetch | Auth | Cache |
|---|---|---|---|---|---|
| `/` | **SSG** | Public marketing page, content never changes at runtime | None | None | Build-time only |
| `/pricing` | **ISR (120s)** | Public pricing data from backend; needs to stay fresh without on-demand SSR | Server (`fetch` with `next.revalidate=120`) | None | 120-second stale-while-revalidate |
| `/login` | **CSR (interactive)** | Form state, client-side Zod validation, fetch to BFF | Client (BFF `/api/auth/login`) | Redirect if already authed | None |
| `/register` | **CSR (interactive)** | Same as login — form with password confirmation | Client (BFF `/api/auth/register`) | None | None |
| `/dashboard` | **SSR** | Personalised stats must reflect live backend data; check auth on server | Server (`fetch` with `cache: 'no-store'`) | Redirect if no session | None |
| `/tickets` | **CSR** via TanStack Query | Filter, search, pagination state lives in URL/client; real-time updates via Socket.IO | Client (BFF proxy) | Server-side session check in page.tsx | TanStack staleTime 30s |
| `/tickets/[id]` | **Hybrid** (SSR + CSR) | Initial data fetched on server for fast load & 404 handling; comments and status are interactive | Server for initial ticket, Client for comments/status | Server-side session + 404/403 redirect | `no-store` |
| `/admin/users` | **SSR (protected)** | Admin-only server check; user table is interactive client | Client (BFF proxy) | Double-checked in middleware AND page.tsx server component | None |
| `/403` | **SSG** | Static error page | None | None | Build-time |
| `/404` | **SSG** | Next.js built-in `not-found.tsx` | None | None | Build-time |

## Notes

- All `'force-dynamic'` pages (dashboard) set `export const dynamic = 'force-dynamic'` to prevent accidental static caching.
- Middleware (`src/middleware.ts`) runs on every request and handles early redirects for unauthenticated access and admin-only routes — but is NOT the only auth layer.
- Server Components and Server Actions re-read the session from HTTP-only cookies and validate it independently of the middleware.
- TanStack Query caches are invalidated via Socket.IO events so stale data is never displayed to the user.
