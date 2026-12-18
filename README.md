# AP Top 25

Guess the weekly AP Top 25 for NCAA football and men's and women's basketball.

Built with the [T3 Stack](https://create.t3.gg/) (Next.js, NextAuth, Drizzle, tRPC, Tailwind).

## Tech

- [Next.js](https://nextjs.org)
- [NextAuth.js](https://next-auth.js.org)
- [Drizzle](https://orm.drizzle.team)
- [Tailwind CSS](https://tailwindcss.com)
- [tRPC](https://trpc.io)

## Setup

1. Copy `.env.example` to `.env` and fill in secrets. Auth uses email + password (no OAuth).
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the local Postgres database (matches the default `DATABASE_URL` in `.env.example`):

   ```bash
   docker compose up -d
   ```

   Stop it later with `docker compose down`. Data is kept in a named volume; use `docker compose down -v` only if you want a clean database.

4. Push the Drizzle schema into the database:

   ```bash
   npm run db:push
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

6. Create an account at `/signup`, then sign in at `/login`.

7. Promote the first Super Admin (one-time), then **sign out and sign back in** so the session picks up the new role:

   ```bash
   SUPER_ADMIN_EMAIL=you@example.com npm run db:seed:super-admin
   ```

   Open **Admin** in the nav to manage Member / Admin / Super Admin roles.
