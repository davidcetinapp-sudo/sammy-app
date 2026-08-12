import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  createConflict,
  listUnresolvedConflicts,
  resolveConflict,
} from "@/db/repositories/conflict-repository";
import { createFamily } from "@/db/repositories/family-repository";

/**
 * `syncConflicts` es puramente local (docs/OFFLINE_SYNC.md, "Política
 * de conflictos") — nunca pasa por `syncQueue`/Firestore. Estos tests
 * cubren el repositorio en aislamiento; `pull-sync.test.ts` cubre
 * cuándo `pull-sync.ts` decide crear uno.
 */
describe("conflict-repository", () => {
  beforeEach(async () => {
    await Promise.all(getDb().tables.map((t) => t.clear()));
  });

  it("createConflict stores a full record and defaults to unresolved", async () => {
    const conflict = await createConflict({
      entityTable: "families",
      entityId: "fam_1",
      version: 2,
      localSnapshot: { name: "Local" },
      remoteSnapshot: { name: "Remoto" },
    });

    expect(conflict.resolvedAt).toBeUndefined();
    const stored = await getDb().syncConflicts.get(conflict.id);
    expect(stored?.entityTable).toBe("families");
  });

  it("listUnresolvedConflicts excludes resolved ones and sorts oldest first", async () => {
    const first = await createConflict({
      entityTable: "families",
      entityId: "fam_1",
      version: 2,
      localSnapshot: {},
      remoteSnapshot: {},
    });
    const second = await createConflict({
      entityTable: "babies",
      entityId: "baby_1",
      version: 3,
      localSnapshot: {},
      remoteSnapshot: {},
    });
    await getDb().syncConflicts.update(first.id, {
      resolvedAt: new Date().toISOString(),
    });

    const unresolved = await listUnresolvedConflicts();

    expect(unresolved.map((c) => c.id)).toEqual([second.id]);
  });

  it("resolveConflict('local') clears the conflict syncStatus without touching content or the sync queue", async () => {
    const family = await createFamily("Nombre local", "user_1");
    await getDb().families.update(family.id, { syncStatus: "conflict" });
    await getDb().syncQueue.clear();
    const conflict = await createConflict({
      entityTable: "families",
      entityId: family.id,
      version: family.version,
      localSnapshot: { ...family },
      remoteSnapshot: { ...family, name: "Nombre remoto" },
    });

    await resolveConflict(conflict.id, "local");

    const record = await getDb().families.get(family.id);
    expect(record?.name).toBe("Nombre local");
    expect(record?.syncStatus).toBe("synced");
    expect(await getDb().syncQueue.count()).toBe(0);

    const resolved = await getDb().syncConflicts.get(conflict.id);
    expect(resolved?.resolvedAt).toBeDefined();
    expect(resolved?.resolution).toBe("local");
  });

  it("resolveConflict('remote') overwrites the local record, bumps version past the tie, and re-enqueues", async () => {
    const family = await createFamily("Nombre local", "user_1");
    await getDb().families.update(family.id, { syncStatus: "conflict" });
    await getDb().syncQueue.clear();
    const conflict = await createConflict({
      entityTable: "families",
      entityId: family.id,
      version: family.version,
      localSnapshot: { ...family },
      remoteSnapshot: { ...family, name: "Nombre remoto" },
    });

    await resolveConflict(conflict.id, "remote");

    const record = await getDb().families.get(family.id);
    expect(record?.name).toBe("Nombre remoto");
    expect(record?.version).toBe(family.version + 1);
    expect(record?.syncStatus).toBe("pending");

    const queued = await getDb().syncQueue.toArray();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({
      entityTable: "families",
      entityId: family.id,
      operation: "update",
    });

    const resolved = await getDb().syncConflicts.get(conflict.id);
    expect(resolved?.resolution).toBe("remote");
  });

  it("resolving an already-resolved conflict is a no-op", async () => {
    const conflict = await createConflict({
      entityTable: "families",
      entityId: "fam_1",
      version: 2,
      localSnapshot: { name: "A" },
      remoteSnapshot: { name: "B" },
    });
    await resolveConflict(conflict.id, "local");

    await resolveConflict(conflict.id, "remote");

    const stored = await getDb().syncConflicts.get(conflict.id);
    expect(stored?.resolution).toBe("local"); // no se sobrescribió
  });
});
