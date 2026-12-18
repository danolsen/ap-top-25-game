# Plan: Admin User Permissions Interface

**Spec:** [`_specs/admin-user-permissions.md`](../_specs/admin-user-permissions.md)  
**Branch:** `grok/feature/admin-user-permissions`  
**Scope:** Permission model + super-admin permissions UI/API only. No Top 25 submit/edit product work.

---

## Resolved decisions (from spec)

| Topic | Decision |
|-------|----------|
| Roles (internal) | `user` \| `admin` \| `super_admin` |
| Labels (UI) | Member / Admin / Super Admin |
| Permissions UI access | **Super admin only** |
| First super admin | One-time seed script (promote by email) |
| Demote super admins | Allowed, but **block demoting/removing the last remaining super admin** |
| Schema apply (local) | `npm run db:push` per `AGENTS.md` |
| Top 25 APIs | Out of scope; role intent documented only |

---

## Current codebase anchors

- Users table: [`src/server/db/schema.ts`](../src/server/db/schema.ts) — no role column yet; prefix `ap_top_25_`.
- Auth: Credentials + **JWT** in [`src/server/auth/config.ts`](../src/server/auth/config.ts); session currently exposes `id` + `username` only.
- tRPC: [`protectedProcedure`](../src/server/api/trpc.ts) / [`publicProcedure`](../src/server/api/trpc.ts); routers registered in [`src/server/api/root.ts`](../src/server/api/root.ts).
- Page gate: [`ProtectedPage`](../src/components/layout/ProtectedPage.tsx) — auth only, no role check.
- Nav: [`Navbar`](../src/components/layout/Navbar.tsx) — no admin link.
- No test runner in `package.json` today; verification leans on typecheck/lint plus small permission-helper unit tests (add Vitest for that only).

```mermaid
flowchart TD
  Signup["user.register"] --> DefaultRole["role = user"]
  Login["Credentials authorize"] --> JWT["JWT: id username role"]
  JWT --> Session["session.user.role"]
  Session --> Nav["Navbar Admin link if super_admin"]
  Session --> Page["/admin/users gate"]
  Page --> ListAPI["admin.listUsers"]
  Page --> UpdateAPI["admin.updateUserRole"]
  UpdateAPI --> LastSA["Block if last super_admin lost"]
  Seed["db:seed:super-admin"] --> Promote["SET role = super_admin by email"]
```

---

## 1. Domain model

### 1.1 Enum and column

In [`src/server/db/schema.ts`](../src/server/db/schema.ts):

- Add Postgres enum via Drizzle `pgEnum("user_role", ["user", "admin", "super_admin"])` (physical name under table creator / clear naming: e.g. export `userRoleEnum`).
- Add on `users`:
  - `role`: enum column, `notNull()`, **default** `"user"` so existing rows and new signups are Members.
- Index: optional `user_role_idx` on `role` for admin list filters later (include if cheap; not required for v1).

### 1.2 Shared constants (single source of truth)

Create [`src/server/auth/roles.ts`](../src/server/auth/roles.ts) (or `src/lib/roles.ts`):

- `USER_ROLES` const array / zod enum: `user` | `admin` | `super_admin`
- `ROLE_LABELS`: `{ user: "Member", admin: "Admin", super_admin: "Super Admin" }`
- Helpers:
  - `isSuperAdmin(role)`
  - `isStaff(role)` → `admin | super_admin` (for **future** Top 25 submit; unused by UI in this feature except documentation)
  - `canManageRoles(role)` → `isSuperAdmin` only

Keep helpers pure (easy to unit test).

### 1.3 Apply schema

- Local/dev: `npm run db:push` after schema change; confirm with `npm run typecheck`.
- Do **not** ship Top 25 tables or unrelated schema in this feature.
- Production note (docs only in README/AGENTS if touched): prefer `db:generate` + `db:migrate` later; this feature follows existing `db:push` convention.

---

## 2. Auth session: expose `role`

### 2.1 Type augmentation

In [`src/server/auth/config.ts`](../src/server/auth/config.ts):

- Extend `Session["user"]` and `User` with `role: "user" | "admin" | "super_admin"`.

### 2.2 Credentials `authorize`

Return `role: user.role` alongside id/email/name/image/username so the initial JWT gets the DB value at login.

### 2.3 JWT refresh from DB (**required**)

Because sessions are JWT-based, a role change must not leave the target user stuck with a stale role until re-login.

**Approach:** In the `jwt` callback, whenever `token.sub` is present, load `users.role` (and username if desired) from the DB and write onto the token. That keeps Navbar/UI gates accurate after a super admin changes someone’s role (next session read).

- On initial sign-in (`user` present): set `token.role` from `user.role`.
- On subsequent calls: re-read role from DB by `token.sub`; if user missing, invalidate appropriately.

### 2.4 Session callback

Map `token.role` → `session.user.role` (with safe fallback `"user"` if missing).

### 2.5 Register path

[`user.register`](../src/server/api/routers/user.ts) should not set role explicitly (DB default `"user"`). Do not allow clients to pass a role.

---

## 3. tRPC authorization layer

### 3.1 New procedure: `superAdminProcedure`

In [`src/server/api/trpc.ts`](../src/server/api/trpc.ts):

- Chain after `protectedProcedure` (or equivalent middleware).
- Prefer **DB lookup** of `ctx.session.user.id` → `role` for authorization decisions on mutating/listing admin APIs (defense in depth even if JWT were stale for one tick).
- If role ≠ `super_admin`, throw `TRPCError` `{ code: "FORBIDDEN" }`.
- Narrow ctx with `role: "super_admin"`.

Optional later (out of scope UI): `adminProcedure` for `admin | super_admin` when Top 25 submit ships—**do not add unused procedures unless needed for clarity**; if added, leave unused and undocumented in UI.

### 3.2 New router: `admin`

Create [`src/server/api/routers/admin.ts`](../src/server/api/routers/admin.ts); register as `admin: adminRouter` in [`src/server/api/root.ts`](../src/server/api/root.ts).

#### `admin.listUsers` — `superAdminProcedure` query

- Input (optional): `{ search?: string }` (email/name/username ilike); keep simple—skip pagination for v1 unless list grows; if implementing pagination, use `{ limit, cursor }` with a sensible default limit (e.g. 50).
- **Commit to v1:** no pagination; return up to a hard max (e.g. 200) ordered by `createdAt` desc; optional `search` string filters email/name/username.
- Output columns only: `id`, `name`, `email`, `username`, `role`, `createdAt` — never `passwordHash`.

#### `admin.updateUserRole` — `superAdminProcedure` mutation

- Input: `{ userId: string, role: z.enum([...]) }`
- Rules:
  1. Target user must exist; else `NOT_FOUND`.
  2. If target currently `super_admin` and new role is not `super_admin`: count other super admins; if count would drop to 0, throw `PRECONDITION_FAILED` (or `BAD_REQUEST`) with message that the last Super Admin cannot be demoted.
  3. Self-demotion allowed **only if** another super admin remains (same last-super-admin rule).
  4. Update with `.returning({ id, email, role, ... })` using **column refs** per `AGENTS.md`.
- Return updated public fields for the UI to refresh the row.

No other admin procedures in this feature.

---

## 4. Bootstrap: first super admin

### 4.1 Script

Create [`src/server/db/seed-super-admin.ts`](../src/server/db/seed-super-admin.ts):

- Read email from CLI arg or `SUPER_ADMIN_EMAIL` env.
- Find user by normalized email; if missing, exit with clear error (“sign up first, then re-run”).
- Set `role = super_admin`.
- Log success; `process.exit(0)`.

### 4.2 npm script

In [`package.json`](../package.json): `"db:seed:super-admin": "tsx src/server/db/seed-super-admin.ts"`  
Add `tsx` as a devDependency if not already present.

### 4.3 Docs

Update [`README.md`](../README.md) Setup with:

1. Sign up at `/signup`
2. `SUPER_ADMIN_EMAIL=you@example.com npm run db:seed:super-admin`
3. Sign out/in (or wait for JWT refresh) and open Admin

No env schema change required if the script reads `process.env` / argv directly (keeps `src/env.js` free of bootstrap-only vars). If using env, document in `.env.example` as optional comment only.

---

## 5. UI

### 5.1 Route gate

Create [`src/app/admin/users/page.tsx`](../src/app/admin/users/page.tsx):

- Use an enhanced gate (extend `ProtectedPage` or new `SuperAdminPage`):
  - Not signed in → redirect `/login`
  - Signed in but not `super_admin` → redirect `/` (or a simple “not authorized” page—**commit to redirect home** to avoid new error page surface)
- Prefer checking **session.role** for redirect; APIs still enforce via DB.

### 5.2 Page composition

- Server page loads shell + heading “User permissions”.
- Client component [`src/components/admin/UserPermissionsTable.tsx`](../src/components/admin/UserPermissionsTable.tsx):
  - `api.admin.listUsers.useQuery`
  - Table/list: name, email, username, role badge (labels from `ROLE_LABELS`)
  - Role control: select or dropdown with Member / Admin / Super Admin
  - `api.admin.updateUserRole.useMutation` → toast success/error (sonner); invalidate list query
  - Disable or confirm when changing own role; still allow if another super admin exists (server is source of truth)
  - Loading and empty states using existing UI primitives (`Button`, `Badge`, `Input` for search if implemented)

Reuse existing shadcn/Base UI components; do not add a full admin design system. No cards-for-decoration beyond what’s needed for a clear settings-style list.

### 5.3 Navigation

Update [`Navbar.tsx`](../src/components/layout/Navbar.tsx):

- If `session.user.role === "super_admin"`, show “Admin” link to `/admin/users` (top nav and/or avatar dropdown).
- Do **not** show for `admin` or `user`.

### 5.4 Layout

No nested admin layout required unless shared chrome appears; single page is enough. Do not build a multi-section admin dashboard.

---

## 6. Explicit non-goals (do not implement)

- Top 25 / poll submit or edit UI or tRPC
- Teams, guesses, scoring
- Role badges on public profiles
- Email on role change
- Basic-admin read-only admin shell
- Changing email/password auth
- Broad refactor of Auth adapter / switching off JWT

---

## 7. File checklist

| Action | Path |
|--------|------|
| Modify | `src/server/db/schema.ts` |
| Create | `src/server/auth/roles.ts` |
| Modify | `src/server/auth/config.ts` |
| Modify | `src/server/api/trpc.ts` |
| Create | `src/server/api/routers/admin.ts` |
| Modify | `src/server/api/root.ts` |
| Create | `src/server/db/seed-super-admin.ts` |
| Modify | `package.json` (+ lockfile for `tsx` / `vitest` if added) |
| Create | `src/app/admin/users/page.tsx` |
| Create | `src/components/admin/UserPermissionsTable.tsx` |
| Create | `src/components/layout/SuperAdminPage.tsx` (or extend ProtectedPage) |
| Modify | `src/components/layout/Navbar.tsx` |
| Modify | `README.md` |
| Create | `src/server/auth/roles.test.ts` (Vitest) |

---

## 8. Implementation order

1. Schema enum + `role` column → `db:push` → typecheck  
2. `roles.ts` helpers + labels + unit tests  
3. Auth session/JWT wiring (authorize + jwt DB refresh + session)  
4. `superAdminProcedure` + `admin` router (list + update + last-super-admin guard)  
5. Seed script + npm script + README  
6. `SuperAdminPage` + `/admin/users` + `UserPermissionsTable`  
7. Navbar link  
8. Manual matrix + `npm run typecheck` + `npm run check`

---

## 9. Verification matrix

| Actor | Open `/admin/users` | `listUsers` | `updateUserRole` |
|-------|---------------------|-------------|------------------|
| Signed out | → login | UNAUTHORIZED | UNAUTHORIZED |
| Member (`user`) | → home | FORBIDDEN | FORBIDDEN |
| Admin (`admin`) | → home | FORBIDDEN | FORBIDDEN |
| Super Admin | OK | OK | OK |
| Super Admin demotes last SA | — | — | Error, no change |
| New signup | role defaults Member | — | — |

**Commands:**

- `npm run db:push`
- `SUPER_ADMIN_EMAIL=... npm run db:seed:super-admin`
- `npm run typecheck`
- `npm run check`
- `npm run test` (Vitest for `roles` helpers / last-super-admin pure logic if extracted)

**Manual:** three accounts (or one account re-seeded between role changes); confirm Navbar Admin visibility; change roles; confirm last-super-admin protection; confirm Member/Admin labels in UI.

---

## 10. Definition of done

- [ ] `role` persisted with default `user`
- [ ] Session exposes `role`; JWT refreshes from DB
- [ ] Super-admin-only list + update APIs with last-super-admin guard
- [ ] Seed script bootstraps first super admin by email
- [ ] `/admin/users` UI lists users and changes roles with Member/Admin/Super Admin labels
- [ ] Navbar Admin link only for super admins
- [ ] No Top 25 submit/edit code shipped
- [ ] typecheck + biome check pass; role helper tests pass
