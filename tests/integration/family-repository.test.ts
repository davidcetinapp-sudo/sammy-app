import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  createFamily,
  getFamily,
  updateFamily,
  removeFamily,
  listFamilies,
} from "@/db/repositories/family-repository";
import { listPending } from "@/sync/queue-repository";

describe("family repository (createRepository factory)", () => {
  beforeEach(async () => {
    await getDb().families.clear();
    await getDb().syncQueue.clear();
  });

  it("creates a family with a full sync envelope and enqueues a create op", async () => {
    const family = await createFamily("Familia de Samuel", "user_1");

    expect(family.id).toBeTruthy();
    expect(family.name).toBe("Familia de Samuel");
    expect(family.syncStatus).toBe("local");
    expect(family.version).toBe(1);
    expect(family.createdBy).toBe("user_1");

    const stored = await getFamily(family.id);
    expect(stored).toEqual(family);

    const queued = await listPending();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({
      entityTable: "families",
      entityId: family.id,
      operation: "create",
    });
  });

  it("bumps the version and marks pending on update, and enqueues an update op", async () => {
    const family = await createFamily("Familia", "user_1");

    const updated = await updateFamily(family.id, { name: "Familia Actualizada" });

    expect(updated.name).toBe("Familia Actualizada");
    expect(updated.version).toBe(2);
    expect(updated.syncStatus).toBe("pending");

    const queued = await listPending();
    expect(queued.map((e) => e.operation)).toEqual(["create", "update"]);
  });

  it("tombstones instead of hard-deleting, and enqueues a delete op", async () => {
    const family = await createFamily("Familia", "user_1");

    await removeFamily(family.id);

    const stored = await getFamily(family.id);
    expect(stored?.deletedAt).toBeTruthy();
    expect(stored?.syncStatus).toBe("pending");

    const queued = await listPending();
    expect(queued.map((e) => e.operation)).toEqual(["create", "delete"]);
  });

  it("excludes tombstoned records from list()", async () => {
    const keep = await createFamily("Se queda", "user_1");
    const remove = await createFamily("Se borra", "user_1");
    await removeFamily(remove.id);

    const families = await listFamilies();

    expect(families.map((f) => f.id)).toEqual([keep.id]);
  });
});
