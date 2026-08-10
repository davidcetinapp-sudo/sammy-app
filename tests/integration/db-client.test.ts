import { describe, expect, it, beforeEach } from "vitest";
import { SammyDatabase } from "@/db/client";
import type { FamilyRecord } from "@/db/schema";

describe("SammyDatabase (Dexie)", () => {
  let db: SammyDatabase;

  beforeEach(() => {
    // Nombre único por test para aislar IndexedDB fake entre casos.
    db = new SammyDatabase(`sammy-db-test-${crypto.randomUUID()}`);
  });

  it("persists and reads back a family record offline (no network involved)", async () => {
    const family: FamilyRecord = {
      id: "fam_1",
      name: "Familia Demo",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: "user_1",
      deviceId: "device_1",
      syncStatus: "local",
      version: 1,
    };

    await db.families.add(family);
    const stored = await db.families.get("fam_1");

    expect(stored).toEqual(family);
  });

  it("indexes babies by familyId for scoped queries", async () => {
    await db.babies.bulkAdd([
      {
        id: "baby_1",
        familyId: "fam_1",
        name: "Samuel",
        stage: "infant",
        timezone: "America/Bogota",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "user_1",
        deviceId: "device_1",
        syncStatus: "local",
        version: 1,
      },
      {
        id: "baby_2",
        familyId: "fam_other",
        name: "Otro Bebé",
        stage: "toddler",
        timezone: "America/Bogota",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "user_1",
        deviceId: "device_1",
        syncStatus: "local",
        version: 1,
      },
    ]);

    const babiesInFamily = await db.babies.where("familyId").equals("fam_1").toArray();

    expect(babiesInFamily).toHaveLength(1);
    expect(babiesInFamily[0]?.name).toBe("Samuel");
  });
});
