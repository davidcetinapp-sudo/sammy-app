import { describe, expect, it } from "vitest";
import {
  defaultPermissionsForRole,
  hasPermission,
} from "@/domain/permissions/permission-model";

describe("defaultPermissionsForRole", () => {
  it("owner gets every area granted", () => {
    const perms = defaultPermissionsForRole("owner");
    expect(Object.values(perms).every(Boolean)).toBe(true);
  });

  it("caregiver starts with only routine granted — health/documents/treatments are opt-in", () => {
    const perms = defaultPermissionsForRole("caregiver");
    expect(perms.routine).toBe(true);
    expect(perms.health).toBe(false);
    expect(perms.documents).toBe(false);
    expect(perms.treatments).toBe(false);
  });

  it("viewer starts with nothing granted — the owner must explicitly share", () => {
    const perms = defaultPermissionsForRole("viewer");
    expect(Object.values(perms).every((v) => v === false)).toBe(true);
  });
});

describe("hasPermission", () => {
  it("owner can always view and edit every area, regardless of the permissions map", () => {
    const owner = {
      role: "owner" as const,
      permissions: defaultPermissionsForRole("viewer"),
    };
    expect(hasPermission(owner, "health", "view")).toBe(true);
    expect(hasPermission(owner, "health", "edit")).toBe(true);
  });

  it("caregiver can view and edit an area explicitly granted to them", () => {
    const caregiver = {
      role: "caregiver" as const,
      permissions: { ...defaultPermissionsForRole("caregiver"), health: true },
    };
    expect(hasPermission(caregiver, "health", "view")).toBe(true);
    expect(hasPermission(caregiver, "health", "edit")).toBe(true);
  });

  it("caregiver cannot view or edit an area not granted to them", () => {
    const caregiver = {
      role: "caregiver" as const,
      permissions: defaultPermissionsForRole("caregiver"),
    };
    expect(hasPermission(caregiver, "documents", "view")).toBe(false);
    expect(hasPermission(caregiver, "documents", "edit")).toBe(false);
  });

  it("viewer can view a granted area but never edit it, even though it's granted", () => {
    const viewer = {
      role: "viewer" as const,
      permissions: { ...defaultPermissionsForRole("viewer"), routine: true },
    };
    expect(hasPermission(viewer, "routine", "view")).toBe(true);
    expect(hasPermission(viewer, "routine", "edit")).toBe(false);
  });

  it("viewer cannot view an area that was never granted", () => {
    const viewer = {
      role: "viewer" as const,
      permissions: defaultPermissionsForRole("viewer"),
    };
    expect(hasPermission(viewer, "routine", "view")).toBe(false);
  });
});
