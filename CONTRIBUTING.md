# Contributing to NutriFund Backend

## Getting Started

```bash
git clone https://github.com/your-org/nutrifund-backend.git
cd nutrifund-backend
npm install
cp .env.example .env
# Set up PostgreSQL and update DATABASE_URL
npm run db:migrate
npm run db:seed
npm run dev
```

## Branch Naming

```
feat/endpoint-name       # New API endpoints or features
fix/bug-description      # Bug fixes
chore/task-description   # Maintenance
docs/update-description  # Documentation
```

## Commit Messages

Follow Conventional Commits:
```
feat: add campaign search endpoint
fix: prevent duplicate donation recording
chore: upgrade Prisma to v5.15
docs: add API examples to README
```

## Code Standards

- TypeScript strict mode — no `any`
- All request bodies validated with Zod schemas
- Controllers only handle HTTP — business logic goes in services
- Use `createError()` for consistent error responses
- Log with `logger` (Winston), not `console.log`
- Parameterized queries only — Prisma handles this automatically

## File Structure

```
src/
  controllers/   # Route handlers (HTTP in, HTTP out)
  routes/        # Express router definitions
  services/      # Business logic (Stellar, etc.)
  middlewares/   # Express middleware
  utils/         # Shared utilities (logger, etc.)
  config/        # Database and app config
prisma/
  schema.prisma  # Database schema
  seed.ts        # Sample data
```

## Adding a New Endpoint

1. Add Zod schema for request validation
2. Write controller function in `controllers/`
3. Register route in `routes/`
4. Update README API docs

## Pull Request Process

1. Fork and create branch from `main`
2. Make changes with clear commits
3. Run `npm run lint` and `npm run build`
4. Open PR with description and test steps
5. Reference related issues

## Reporting Issues

Include:
- Endpoint and HTTP method
- Request body / query params
- Expected vs actual response
- Error logs if available

## Beginner Tasks

- Add input validation to existing endpoints
- Improve error messages
- Add pagination to a new endpoint
- Write API documentation examples
- Add request logging middleware

## Questions?

Open a GitHub Discussion.
