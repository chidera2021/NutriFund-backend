# NutriFund Backend

> REST API for the NutriFund platform — campaign management, donation records, and Stellar transaction verification.

## Overview

Node.js + Express API backed by PostgreSQL (via Prisma ORM). Handles campaign CRUD, donation recording, Stellar transaction verification, and public stats.

## Features

- Campaign CRUD with admin protection
- Donation recording with duplicate prevention
- Background Stellar transaction verification
- Public donation feed API
- Platform statistics endpoint
- Rate limiting and security headers
- Structured logging

## Tech Stack

- **Node.js** + **Express**
- **TypeScript**
- **PostgreSQL** + **Prisma ORM**
- **Stellar SDK** (transaction verification)
- **Zod** (request validation)
- **Winston** (logging)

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
# Edit .env with your DATABASE_URL and other values

# 4. Run database migrations
npm run db:migrate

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

## Prisma Migration

```bash
# Create and apply a new migration
npm run db:migrate

# Apply migrations in production
npx prisma migrate deploy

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
| `ADMIN_SECRET` | Bearer token for admin routes | — |

## API Endpoints

### Campaigns
```
GET    /api/campaigns          List campaigns (paginated, filterable)
GET    /api/campaigns/:id      Get campaign by ID
POST   /api/campaigns          Create campaign (admin)
PATCH  /api/campaigns/:id      Update campaign (admin)
DELETE /api/campaigns/:id      Deactivate campaign (admin)
```

### Donations
```
GET    /api/donations          List donations (paginated)
POST   /api/donations          Record a donation
GET    /api/donations/:id      Get donation by ID
```

### Stats
```
GET    /api/stats              Platform statistics
GET    /health                 Health check
```

### Example: Create Donation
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
npm run db:migrate   # Run Prisma migrations
npm run db:seed      # Seed sample data
npm run db:studio    # Open Prisma Studio
npm run lint         # ESLint
```

## Deployment (Railway / Render)

1. Push to GitHub
2. Connect repo to Railway or Render
3. Add environment variables in dashboard
4. Set build command: `npm run build`
5. Set start command: `npm run start`
6. Add PostgreSQL plugin (Railway) or external DB

## Architecture

```
Express App
  ├── Routes (campaign, donation, stats)
  ├── Controllers (request handling + validation)
  ├── Services (Stellar verification)
  ├── Middlewares (auth, error, rate limit)
  └── Prisma ORM → PostgreSQL
```

## Future Improvements

- [ ] JWT authentication for NGO accounts
- [ ] Webhook notifications for donation milestones
- [ ] Soroban contract event indexing
- [ ] Email receipts for donors
- [ ] Admin dashboard API

## License

MIT
