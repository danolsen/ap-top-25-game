import { z } from "zod";

export const USER_ROLES = ["user", "admin", "super_admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const userRoleSchema = z.enum(USER_ROLES);

export const ROLE_LABELS: Record<UserRole, string> = {
  user: "Member",
  admin: "Admin",
  super_admin: "Super Admin",
};

export function isSuperAdmin(role: UserRole): boolean {
  return role === "super_admin";
}

export function canManageRoles(role: UserRole): boolean {
  return isSuperAdmin(role);
}

/**
 * True when demoting a super_admin would leave zero super admins.
 * `superAdminCount` is the current total of users with role super_admin.
 */
export function wouldRemoveLastSuperAdmin(
  currentRole: UserRole,
  nextRole: UserRole,
  superAdminCount: number,
): boolean {
  return (
    currentRole === "super_admin" &&
    nextRole !== "super_admin" &&
    superAdminCount <= 1
  );
}

/** Escape `\`, `%`, and `_` for use inside SQL LIKE/ILIKE patterns. */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}
