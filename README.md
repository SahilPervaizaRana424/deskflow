# DeskFlow

DeskFlow is organized as a monorepo with separate backend and frontend workspaces.

**Live app:** https://deskflow-lovat.vercel.app

## Structure

```text
deskflow/
├── backend/                 # Node.js, Express, MongoDB, Redis, Kafka, Socket.IO
│   ├── consumers/
│   ├── docs/
│   ├── public/
│   ├── scripts/
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/                # Next.js application workspace
│   ├── public/
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── lib/
│       ├── styles/
│       └── types/
├── docs/                    # Shared API and architecture assets
├── docker-compose.yml
└── package.json
```

## Development

```bash
npm install

# Backend on http://localhost:3000
npm run dev:backend

# Frontend on http://localhost:3001
npm run dev:frontend
```

Configure `backend/.env` from `backend/.env.example`. Configure `frontend/.env.local` from `frontend/.env.example`.

## Commands

```bash
npm run seed
npm test
npm run test:coverage
docker compose up -d
```

Backend setup and API documentation are in [backend/README.md](backend/README.md).
