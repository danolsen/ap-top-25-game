# Project Rules & Architecture

## Tech Stack
- **Framework:** Next.js App Router + TypeScript
- **Styling & UI:** Tailwind CSS + shadcn/ui (using **Base UI** primitives — use the `render` prop for composition, NOT Radix `asChild`).
- **API Layer:** tRPC (`~/server/api/routers/*`) — use tRPC procedures for client queries and mutations rather than inline Server Actions.
- **Database:** PostgreSQL with Drizzle ORM (`~/server/db/schema.ts`).
- **Storage & Email:** Cloudflare R2 (`~/server/storage/r2.ts`) and Resend (`~/server/email.ts`).
- **Linter/Formatter:** Biome (`npm run check`).

## Drizzle Conventions
- Always use column references inside `.returning({ id: table.id })` instead of booleans.
- Always run `npm run db:push` after modifying `schema.ts` and verify types with `npm run build`.
