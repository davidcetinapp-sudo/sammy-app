import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { exportAllDataAsJson } from "@/lib/privacy/export-data";
import { clearAllLocalData } from "@/lib/privacy/clear-local-data";
import { createFamily } from "@/db/repositories/family-repository";
import { createBaby } from "@/db/repositories/baby-repository";

describe("privacy: export and clear local data", () => {
  beforeEach(async () => {
    const db = getDb();
    await Promise.all(db.tables.map((t) => t.clear()));
  });

  it("exportAllDataAsJson includes real records the user created", async () => {
    const family = await createFamily("Familia de prueba", "user_1");
    await createBaby(
      {
        familyId: family.id,
        name: "Samuel",
        stage: "infant",
        timezone: "America/Bogota",
      },
      "user_1",
    );

    const json = await exportAllDataAsJson();
    const parsed = JSON.parse(json);

    expect(parsed.app).toBe("SAMMY");
    expect(parsed.tables.families).toHaveLength(1);
    expect(parsed.tables.families[0].name).toBe("Familia de prueba");
    expect(parsed.tables.babies[0].name).toBe("Samuel");
  });

  it("exportAllDataAsJson excludes internal binary/sync bookkeeping tables", async () => {
    const json = await exportAllDataAsJson();
    const parsed = JSON.parse(json);

    expect(parsed.tables.fileBlobs).toBeUndefined();
    expect(parsed.tables.syncQueue).toBeUndefined();
  });

  it("clearAllLocalData wipes every table, including internal ones", async () => {
    const family = await createFamily("Familia de prueba", "user_1");
    await createBaby(
      {
        familyId: family.id,
        name: "Samuel",
        stage: "infant",
        timezone: "America/Bogota",
      },
      "user_1",
    );
    expect(await getDb().families.count()).toBeGreaterThan(0);
    expect(await getDb().syncQueue.count()).toBeGreaterThan(0); // creating enqueues

    await clearAllLocalData();

    expect(await getDb().families.count()).toBe(0);
    expect(await getDb().babies.count()).toBe(0);
    expect(await getDb().syncQueue.count()).toBe(0);
  });
});
