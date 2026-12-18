import { describe, expect, it } from "vitest";
import {
  ROLE_LABELS,
  canManageRoles,
  escapeLikePattern,
  isSuperAdmin,
  wouldRemoveLastSuperAdmin,
} from "./roles";

describe("ROLE_LABELS", () => {
  it("maps internal roles to product labels", () => {
    expect(ROLE_LABELS.user).toBe("Member");
    expect(ROLE_LABELS.admin).toBe("Admin");
    expect(ROLE_LABELS.super_admin).toBe("Super Admin");
  });
});

describe("isSuperAdmin", () => {
  it("is true only for super_admin", () => {
    expect(isSuperAdmin("super_admin")).toBe(true);
    expect(isSuperAdmin("admin")).toBe(false);
    expect(isSuperAdmin("user")).toBe(false);
  });
});

describe("canManageRoles", () => {
  it("is true only for super_admin", () => {
    expect(canManageRoles("super_admin")).toBe(true);
    expect(canManageRoles("admin")).toBe(false);
    expect(canManageRoles("user")).toBe(false);
  });
});

describe("wouldRemoveLastSuperAdmin", () => {
  it("blocks demoting the only super admin", () => {
    expect(wouldRemoveLastSuperAdmin("super_admin", "admin", 1)).toBe(true);
    expect(wouldRemoveLastSuperAdmin("super_admin", "user", 1)).toBe(true);
  });

  it("allows demotion when another super admin remains", () => {
    expect(wouldRemoveLastSuperAdmin("super_admin", "admin", 2)).toBe(false);
  });

  it("allows non-demotion role changes", () => {
    expect(wouldRemoveLastSuperAdmin("super_admin", "super_admin", 1)).toBe(
      false,
    );
    expect(wouldRemoveLastSuperAdmin("admin", "user", 1)).toBe(false);
    expect(wouldRemoveLastSuperAdmin("user", "admin", 0)).toBe(false);
  });
});

describe("escapeLikePattern", () => {
  it("escapes LIKE metacharacters", () => {
    expect(escapeLikePattern("100%_done\\x")).toBe("100\\%\\_done\\\\x");
  });
});
