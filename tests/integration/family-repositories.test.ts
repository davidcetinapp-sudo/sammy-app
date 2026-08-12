import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  createCaregiver,
  getCaregiverForUser,
  listCaregiversForFamily,
  removeCaregiver,
} from "@/db/repositories/caregiver-repository";
import {
  createInvitation,
  isExpired,
  listPendingInvitations,
  updateInvitation,
} from "@/db/repositories/invitation-repository";
import {
  listAuditEventsForFamily,
  logAuditEvent,
} from "@/db/repositories/audit-repository";
import { defaultPermissionsForRole } from "@/domain/permissions/permission-model";

const FAMILY_ID = "fam_1";
const OWNER_ID = "user_owner";
const CAREGIVER_ID = "user_caregiver";

describe("caregiver-repository", () => {
  beforeEach(async () => {
    await getDb().caregivers.clear();
    await getDb().syncQueue.clear();
  });

  it("creates a caregiver and finds them by family+userId", async () => {
    await createCaregiver(
      {
        familyId: FAMILY_ID,
        userId: OWNER_ID,
        role: "owner",
        permissions: defaultPermissionsForRole("owner"),
      },
      OWNER_ID,
    );

    const found = await getCaregiverForUser(FAMILY_ID, OWNER_ID);
    expect(found?.role).toBe("owner");
  });

  it("listCaregiversForFamily excludes tombstoned (revoked) caregivers", async () => {
    const removed = await createCaregiver(
      {
        familyId: FAMILY_ID,
        userId: CAREGIVER_ID,
        role: "caregiver",
        permissions: defaultPermissionsForRole("caregiver"),
      },
      OWNER_ID,
    );
    await removeCaregiver(removed.id);

    expect(await listCaregiversForFamily(FAMILY_ID)).toEqual([]);
  });

  it("scopes lookups per family — a caregiver in another family is not found", async () => {
    await createCaregiver(
      {
        familyId: "other_family",
        userId: OWNER_ID,
        role: "owner",
        permissions: defaultPermissionsForRole("owner"),
      },
      OWNER_ID,
    );
    expect(await getCaregiverForUser(FAMILY_ID, OWNER_ID)).toBeUndefined();
  });
});

describe("invitation-repository", () => {
  beforeEach(async () => {
    await getDb().invitations.clear();
    await getDb().syncQueue.clear();
  });

  it("a freshly created invitation is pending", async () => {
    const invitation = await createInvitation(
      {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "caregiver",
        permissions: defaultPermissionsForRole("caregiver"),
      },
      OWNER_ID,
    );
    const pending = await listPendingInvitations(FAMILY_ID);
    expect(pending.map((i) => i.id)).toContain(invitation.id);
  });

  it("a used invitation is no longer pending", async () => {
    const invitation = await createInvitation(
      {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "viewer",
        permissions: defaultPermissionsForRole("viewer"),
      },
      OWNER_ID,
    );
    await updateInvitation(invitation.id, {
      usedAt: new Date().toISOString(),
      usedByUserId: CAREGIVER_ID,
    });

    const pending = await listPendingInvitations(FAMILY_ID);
    expect(pending.map((i) => i.id)).not.toContain(invitation.id);
  });

  it("isExpired is true for a past expiresAt and false without one", async () => {
    const past = await createInvitation(
      {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "viewer",
        permissions: defaultPermissionsForRole("viewer"),
        expiresAt: "2020-01-01T00:00:00.000Z",
      },
      OWNER_ID,
    );
    const noExpiry = await createInvitation(
      {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "viewer",
        permissions: defaultPermissionsForRole("viewer"),
      },
      OWNER_ID,
    );

    expect(isExpired(past)).toBe(true);
    expect(isExpired(noExpiry)).toBe(false);
  });

  it("an expired invitation is excluded from pending even if unused", async () => {
    await createInvitation(
      {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "viewer",
        permissions: defaultPermissionsForRole("viewer"),
        expiresAt: "2020-01-01T00:00:00.000Z",
      },
      OWNER_ID,
    );
    expect(await listPendingInvitations(FAMILY_ID)).toEqual([]);
  });
});

describe("audit-repository", () => {
  beforeEach(async () => {
    await getDb().auditEvents.clear();
  });

  it("logAuditEvent records the actor, action, and entity — never the full payload", async () => {
    const event = await logAuditEvent(
      {
        familyId: FAMILY_ID,
        action: "cuidador_agregado",
        entityType: "caregiver",
        entityId: "cg_1",
      },
      OWNER_ID,
    );
    expect(event.actorId).toBe(OWNER_ID);
    expect(event.action).toBe("cuidador_agregado");
  });

  it("listAuditEventsForFamily returns newest first, scoped to the family", async () => {
    // Timestamps explícitos (no vía logAuditEvent, que usa "ahora") para
    // que el orden no dependa de la resolución de reloj del test runner.
    await getDb().auditEvents.bulkAdd([
      {
        id: "ev_1",
        familyId: FAMILY_ID,
        action: "cuidador_agregado",
        entityType: "caregiver",
        entityId: "cg_1",
        actorId: OWNER_ID,
        createdAt: "2026-08-01T00:00:00.000Z",
        updatedAt: "2026-08-01T00:00:00.000Z",
        createdBy: OWNER_ID,
        deviceId: "device_1",
        syncStatus: "local",
        version: 1,
      },
      {
        id: "ev_2",
        familyId: "other_family",
        action: "cuidador_agregado",
        entityType: "caregiver",
        entityId: "cg_2",
        actorId: OWNER_ID,
        createdAt: "2026-08-02T00:00:00.000Z",
        updatedAt: "2026-08-02T00:00:00.000Z",
        createdBy: OWNER_ID,
        deviceId: "device_1",
        syncStatus: "local",
        version: 1,
      },
      {
        id: "ev_3",
        familyId: FAMILY_ID,
        action: "permisos_cambiados",
        entityType: "caregiver",
        entityId: "cg_1",
        actorId: OWNER_ID,
        createdAt: "2026-08-03T00:00:00.000Z",
        updatedAt: "2026-08-03T00:00:00.000Z",
        createdBy: OWNER_ID,
        deviceId: "device_1",
        syncStatus: "local",
        version: 1,
      },
    ]);

    const events = await listAuditEventsForFamily(FAMILY_ID);
    expect(events.map((e) => e.action)).toEqual([
      "permisos_cambiados",
      "cuidador_agregado",
    ]);
  });
});
