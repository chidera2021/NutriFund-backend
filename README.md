# NutriFund Backend

> REST API for the NutriFund platform — campaign management, donation records, and Stellar transaction verification.

## Overview

Node.js + Express API backed by PostgreSQL (via Prisma ORM). Handles campaign CRUD, donation recording, Stellar transaction verification, and public stats.

## Features

- Campaign CRUD with admin protection
- Donation recording with duplicate prevention
- Background Stellar transaction verification (destination, amount, and asset must match the campaign — not just tx existence)
- Campaign totals only reflect **verified** donations, credited atomically once verification succeeds
- JWT-based admin auth — `ADMIN_SECRET` is exchanged once via login for a short-lived token, never sent on every request
- Public donation feed API, filterable by campaign or donor address
- Platform statistics endpoint
- Rate limiting (general + a tighter limit on donation submission and admin login) and security headers
- Deep health check — `/health` actually probes the database
- Structured logging

## Tech Stack

- **Node.js** + **Express**
- **TypeScript**
- **PostgreSQL** + **Prisma ORM**
- **Stellar SDK** (transaction verification)
- **Zod** (request validation)
- **jsonwebtoken** (admin auth)
- **Winston** (logging)
- **Jest** (tests)

## Prerequisites

- Node.js 18+
- PostgreSQL 14+

## Setup

```bash
# 1. Clone
git clone https://github.com/your-org/nutrifund-backend.git
cd nutrifund-backend

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL, ADMIN_SECRET, JWT_SECRET, and other values

# 4. Apply database migrations
npx prisma migrate deploy

# 5. Generate Prisma client
npm run db:generate

# 6. Seed sample data
npm run db:seed

# 7. Start development server
npm run dev
```

API runs at `http://localhost:4000`.

## PostgreSQL Setup

```bash
# macOS (Homebrew)
brew install postgresql
brew services start postgresql
createdb nutrifund

# Ubuntu/Debian
sudo apt install postgresql
sudo -u postgres createdb nutrifund

# Docker
docker run -d \
  --name nutrifund-db \
  -e POSTGRES_DB=nutrifund \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  postgres:16
```

Then set `DATABASE_URL` in `.env`:
```
DATABASE_URL="postgresql://postgres:password@localhost:5432/nutrifund?schema=public"
```

## Prisma Migrations

Migrations are committed under `prisma/migrations/` — don't generate the
schema from scratch locally and assume it matches what's deployed.

```bash
# Apply existing migrations (production, CI, or a fresh local DB)
npx prisma migrate deploy

# Create a new migration after editing schema.prisma
npm run db:migrate

# Open Prisma Studio (GUI)
npm run db:studio
```

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `4000` |
| `NODE_ENV` | Environment | `development` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `STELLAR_NETWORK` | `testnet` or `mainnet` | `testnet` |
| `HORIZON_URL` | Stellar Horizon URL | testnet |
| `CORS_ORIGINS` | Allowed origins (comma-separated) | `http://localhost:3000` |
| `RATE_LIMIT_WINDOW_MS` / `RATE_LIMIT_MAX` | General API rate limit | `900000` / `100` |
| `DONATION_RATE_LIMIT_WINDOW_MS` / `DONATION_RATE_LIMIT_MAX` | Rate limit on `POST /api/donations` | `900000` / `10` |
| `ADMIN_SECRET` | Login credential exchanged for an admin JWT | — |
| `JWT_SECRET` | Signing secret for admin JWTs | — |
| `JWT_EXPIRES_IN` | Admin JWT lifetime | `12h` |

## API Endpoints

### Auth
```
POST   /api/auth/admin/login   Exchange ADMIN_SECRET for a JWT (rate-limited)
```

### Campaigns
```
GET    /api/campaigns          List campaigns (paginated, filterable)
GET    /api/campaigns/:id      Get campaign by ID
POST   /api/campaigns          Create campaign (admin — Bearer <jwt>)
PATCH  /api/campaigns/:id      Update campaign (admin — Bearer <jwt>)
DELETE /api/campaigns/:id      Deactivate campaign (admin — Bearer <jwt>)
```

### Donations
```
GET    /api/donations          List donations (paginated; filter by campaignId, donorAddress)
POST   /api/donations          Record a donation (rate-limited)
GET    /api/donations/:id      Get donation by ID
```

### Stats
```
GET    /api/stats              Platform statistics
GET    /health                 Health check (includes database connectivity)
```

### Example: Admin login
```bash
curl -X POST http://localhost:4000/api/auth/admin/login \
  -H "Content-Type: application/json" \
  -d '{ "secret": "your-admin-secret" }'
# => { "success": true, "data": { "token": "...", "expiresIn": "12h" } }
```

### Example: Create Donation

Submitting a donation records it as **unverified**; `raisedAmount` and
`donorCount` on the campaign only update once the background Stellar
check confirms the tx hash is a real payment to the campaign's
`stellarAddress`, for this amount and asset.

```bash
curl -X POST http://localhost:4000/api/donations \
  -H "Content-Type: application/json" \
  -d '{
    "campaignId": "clxxx...",
    "donorAddress": "GABC...XYZ",
    "amount": 500,
    "currency": "XLM",
    "txHash": "abc123...",
    "message": "Keep it up!",
    "isAnonymous": false
  }'
```

## Run Commands

```bash
npm run dev          # Development with hot reload
npm run build        # Compile TypeScript
npm run start        # Start compiled server
npm run db:migrate   # Create + apply a new Prisma migration
npm run db:seed      # Seed sample data
npm run db:studio    # Open Prisma Studio
npm run lint         # ESLint
npm test             # Jest test suite
```

## Deployment (Railway / Render)

1. Push to GitHub
2. Connect repo to Railway or Render
3. Add environment variables in dashboard (including `ADMIN_SECRET` and `JWT_SECRET`)
4. Set build command: `npm run build`
5. Set start command: `npm run start`
6. Add PostgreSQL plugin (Railway) or external DB
7. Run `npx prisma migrate deploy` as part of the deploy step

## Architecture

```
Express App
  ├── Routes (auth, campaign, donation, stats)
  ├── Controllers (request handling + validation)
  ├── Services (Stellar verification)
  ├── Middlewares (JWT auth, error, rate limit)
  └── Prisma ORM → PostgreSQL
```

## Future Improvements

- [ ] NGO accounts (multiple admins, not just one shared secret)
- [ ] Webhook notifications for donation milestones
- [ ] Soroban contract event indexing
- [ ] Email receipts for donors
- [ ] Admin dashboard API

## License

MIT
