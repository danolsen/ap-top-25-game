# Feature / Task Name: Admin User Permissions Interface

## 1. Objective & Context
* **Goal:** Add three user permission levels and a basic admin interface so a super admin can view users and assign roles.
* **Background / Problem:** Staff need distinct roles before Top 25 tooling ships. This feature only introduces the permission model and the UI/API to manage it—not poll submit/edit flows.
* **Success Metrics:** New users default to regular user; only super admins can open the admin permissions UI and change roles; basic admins and regular users are denied those actions in the UI and on the server.

## 2. Scope & Guardrails
* **In Scope:**
  * Persist three permission levels on each user account (names TBD; intent below):
    1. **Regular user** — normal app access; no admin interface; cannot manage roles.
    2. **Basic admin** — flagged as staff for future Top 25 **submit** capabilities; **cannot** manage user permissions; **cannot** use role-admin controls in this feature.
    3. **Super admin** — can access the admin permissions UI and **add/change/remove admin levels** for any user (including promoting/demoting basic and super admins), subject to bootstrap/last-super-admin rules.
  * Admin interface limited to: list users, show current permission level, change permission level (super admin only).
  * Expose permission level on the session for UI gating.
  * Server-side enforcement for listing users and updating roles (UI hiding alone is not enough).
  * Bootstrap path for the first super admin (per open questions).
* **Out of Scope (Do Not Touch):**
  * Top 25 / poll **submit** or **edit** UI, APIs, or workflows (document intended privileges only; do not implement them here).
  * Guessing game, scoring, teams, or poll domain features.
  * Changing auth method (email/password stays as-is).
  * Public profile redesign or role badges outside the admin UI.
  * Email notifications for role changes.
  * Broader “admin dashboard” beyond permissions management.
* **Constraints & Dependencies:**
  * Align with Auth.js session model and tRPC protected procedures.
  * Regular users and basic admins must not call role-update APIs successfully.
  * Only super admins may change another user’s permission level.
  * Follow `AGENTS.md` (tRPC for mutations, Drizzle for persistence).

## 3. Open Questions & Blockers
> *Instruction for Agent: Do not assume answers to items marked `[BLOCKING]`. Surface these for user confirmation during Plan Mode before modifying code.*
* **[BLOCKING]** How is the first super admin created (bootstrap / seed / env flag / one-time script)? — document a one-time manual DB/seed step for the initial super admin.
* **[BLOCKING]** Can a super admin demote or remove another super admin, including themselves? — yes, except the system must prevent removing the last remaining super admin.
* **[NON-BLOCKING]** Can basic admins open a read-only admin shell, or is the permissions UI super-admin-only? — default to super-admin-only for this feature.
* **[NON-BLOCKING]** Product-facing labels (`Member` / `Admin` / `Super Admin` vs internal keys). — Let's go with `Member` / `Admin` / `Super Admin`

## 4. Target Files & Architecture
* **Files to Create:**
  * Admin route/page(s) for permissions management only.
  * UI pieces needed for the user list and role change controls.
  * tRPC procedures (or a small admin router) for listing users and updating roles, gated by super admin.
* **Files to Modify:**
  * User schema and auth session payload so permission level is available to the app.
  * Navigation to expose an admin entry point only to allowed roles (super admin for this feature’s default).
* **Data Models / API Contracts:**
  * User has a single permission level: `user` | `admin` | `super_admin` (exact enum naming TBD at implement time).
  * List-users API: callable by `super_admin` only (unless open question resolves otherwise).
  * Role-update API: only callable by `super_admin`; payload identifies target user and new role.
  * No Top 25 submit/edit contracts in this feature.

## 5. Implementation Plan (Step-by-Step)
1. **Model permission levels:** Add and persist a permission level on each user; default new signups to regular user; expose the level on the session.
2. **Enforce role APIs:** Authorize list-users and update-role so only super admins succeed; return unauthorized for everyone else.
3. **Bootstrap first super admin:** Implement the agreed bootstrap path so at least one super admin can use the UI.
4. **Build permissions admin UI:** Restricted page to list users and change permission levels; no Top 25 tooling.
5. **Wire navigation:** Show the admin link only when allowed; clear unauthorized messaging otherwise.
6. **Verify role management only:** Confirm regular / basic admin / super admin access to the permissions UI and role mutations—not Top 25 flows.

## 6. Verification & Acceptance Criteria
* **Automated Tests to Add/Update:**
  * Default new user is regular user.
  * Role update allowed for super admin; denied for basic admin and regular user.
  * User list (admin permissions) allowed for super admin; denied for others (per resolved open question).
* **Verification Commands:**
  * `npm run typecheck`
  * `npm run check`
* **Definition of Done:**
  * [ ] All `[BLOCKING]` open questions resolved
  * [ ] Permission level persisted and present on session
  * [ ] Regular users cannot access the admin permissions UI or change roles
  * [ ] Basic admins cannot manage user permissions
  * [ ] Super admins can list users and assign all three permission levels (within last-super-admin rules)
  * [ ] No Top 25 submit/edit features shipped as part of this work
  * [ ] Typecheck / lint pass with no regressions
  * [ ] Admin permissions UI verified for each role
