import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  listAchievementsForBaby,
  unlockAchievement,
} from "@/db/repositories/achievement-repository";

const FAMILY_ID = "family_1";
const BABY_ID = "baby_1";
const USER_ID = "user_1";

/**
 * `achievements` es puramente local (sección 39 del master doc) pero
 * SÍ se sincroniza a Firestore como cualquier otra entidad de dominio
 * organizativa (a diferencia de `syncConflicts`) — por eso pasa por
 * `enqueue()`. Lo que la hace especial es el id determinístico: cubre
 * el caso de `useCompanion` reevaluando en cada cambio de Dexie.
 */
describe("achievement-repository", () => {
  beforeEach(async () => {
    await getDb().achievements.clear();
    await getDb().syncQueue.clear();
  });

  it("unlockAchievement creates a new achievement and enqueues it for sync", async () => {
    const record = await unlockAchievement(FAMILY_ID, BABY_ID, "first_entry", USER_ID);

    expect(record).not.toBeNull();
    expect(record?.id).toBe(`${BABY_ID}_first_entry`);
    const stored = await listAchievementsForBaby(BABY_ID);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.key).toBe("first_entry");

    const queued = await getDb().syncQueue.toArray();
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ entityTable: "achievements", operation: "create" });
  });

  it("is idempotent — unlocking the same achievement twice never duplicates it", async () => {
    await unlockAchievement(FAMILY_ID, BABY_ID, "first_entry", USER_ID);
    const second = await unlockAchievement(FAMILY_ID, BABY_ID, "first_entry", USER_ID);

    expect(second).toBeNull();
    const stored = await listAchievementsForBaby(BABY_ID);
    expect(stored).toHaveLength(1);
  });

  it("different achievements for the same baby coexist independently", async () => {
    await unlockAchievement(FAMILY_ID, BABY_ID, "first_entry", USER_ID);
    await unlockAchievement(FAMILY_ID, BABY_ID, "explorer", USER_ID);

    const stored = await listAchievementsForBaby(BABY_ID);
    expect(stored.map((a) => a.key).sort()).toEqual(["explorer", "first_entry"]);
  });

  it("listAchievementsForBaby only returns achievements for that baby", async () => {
    await unlockAchievement(FAMILY_ID, BABY_ID, "first_entry", USER_ID);
    await unlockAchievement(FAMILY_ID, "other_baby", "first_entry", USER_ID);

    const stored = await listAchievementsForBaby(BABY_ID);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.babyId).toBe(BABY_ID);
  });
});
