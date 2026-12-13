---
description: "This rule provides standards for my server"
alwaysApply: true
---

# Project Instructions

## Code Style
- Prefer arrow functions for all function definitions
- Keep TypeScript strictness intact; respect path alias `@/`
- Prefer small, focused changes; add comments only where intent is non-obvious
- Use snake_case for database columns (Prisma schema)

## Architecture
- Follow the repository pattern with clear separation of concerns
- Keep business logic in service layers (`src/services`)
- Use controllers only for HTTP request/response handling (`src/controllers`)
- Database access: use Prisma through `src/models` and `src/services/prismaService.ts`; avoid raw queries elsewhere
- New Prisma database schema files must be created under `prisma/models` and relationships mapped into other models if needed
- Prisma access must go through the singleton `prismaService`

## File Structure
- Routes: `src/routes` with registration in `src/routes.ts`
- Route controllers: `src/controllers`
- Services/business logic: `src/services`
- Database models: `src/models` (via Prisma)
- Middleware: `src/middlewares` and aggregator `src/middlewares.ts`
- Utilities/helpers: `src/utils`
  - DTOs/validations: `src/utils/dto`
  - HTTP request helpers: `src/utils/api_requests`
  - Constants: `src/utils/constants`
- Shared types: `src/types` (see `ApiResponseInterface` and Express augmentations)
- Use existing directories instead of inventing new ones; only create new directories when no existing folder matches the use case

## Error Handling
- Add clear, explicit error handling around operations that may fail (database, external APIs, parsing/validation, file I/O, etc.)
- Handle expected error cases (not found, validation issues, unique constraint violations, authorization problems) gracefully with proper HTTP status codes and messages instead of generic 500s
- Use `try/catch` at controller/service boundaries and surface errors using `apiResponse` helpers
- Avoid leaking raw stack traces to clients

## Utilities & Conventions
- API responses: use `apiResponse` from `src/utils/api.helpers.ts`
- Environment config: use `src/utils/constants/Env.ts`
- Validation: use Zod schemas in `src/utils/dto`; infer DTO types from schemas
- Express entrypoint: `src/index.ts`; keep health check at `/health`
- When adding routes/controllers, wire them up in `src/routes.ts` and ensure middleware ordering stays safe (JSON/body parsing, static, compression, helmet, morgan, CORS)

## General Guidelines
- Do not modify or delete code, configs, or data unless explicitly requested
- Keep unrelated files untouched and preserve existing behavior by default

## Testing
- If you add or change functionality, provide or run a targeted check
- Use lightweight HTTP tests (e.g., supertest) or document manual verification steps when no harness exists
- Do not skip verification notes
