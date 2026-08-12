import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  isTypeMuted,
  listNotificationPreferences,
  setNotificationPreference,
} from "@/db/repositories/notification-preference-repository";

const FAMILY_ID = "family_1";
const BABY_ID = "baby_1";
const USER_ID = "user_1";

describe("notification-preference-repository", () => {
  beforeEach(async () => {
    await getDb().notificationPreferences.clear();
    await getDb().syncQueue.clear();
  });

  it("defaults to not muted when no preference has been saved", async () => {
    expect(await isTypeMuted(BABY_ID, "medication")).toBe(false);
  });

  it("setNotificationPreference creates a new preference on first call", async () => {
    await setNotificationPreference(
      FAMILY_ID,
      BABY_ID,
      "medication",
      { inApp: false },
      USER_ID,
    );

    const prefs = await listNotificationPreferences(BABY_ID);
    expect(prefs).toHaveLength(1);
    expect(prefs[0]?.type).toBe("medication");
    expect(prefs[0]?.inApp).toBe(false);
    expect(prefs[0]?.push).toBe(true); // default no tocado
    // Requerido por firestore.rules (isMember(resource.data.familyId))
    // en esta colección — ver comentario en el repositorio.
    expect(prefs[0]?.familyId).toBe(FAMILY_ID);
  });

  it("setNotificationPreference upserts — never creates a second row for the same type", async () => {
    await setNotificationPreference(
      FAMILY_ID,
      BABY_ID,
      "medication",
      { inApp: false },
      USER_ID,
    );
    await setNotificationPreference(
      FAMILY_ID,
      BABY_ID,
      "medication",
      { push: false },
      USER_ID,
    );

    const prefs = await listNotificationPreferences(BABY_ID);
    expect(prefs).toHaveLength(1);
    expect(prefs[0]?.inApp).toBe(false); // se conserva del primer toggle
    expect(prefs[0]?.push).toBe(false); // se aplica el segundo
  });

  it("isTypeMuted reflects inApp:false but is unaffected by push", async () => {
    await setNotificationPreference(
      FAMILY_ID,
      BABY_ID,
      "exam",
      { inApp: false, push: true },
      USER_ID,
    );
    await setNotificationPreference(
      FAMILY_ID,
      BABY_ID,
      "vaccine",
      { push: false },
      USER_ID,
    );

    expect(await isTypeMuted(BABY_ID, "exam")).toBe(true);
    expect(await isTypeMuted(BABY_ID, "vaccine")).toBe(false);
  });

  it("preferences are scoped per baby", async () => {
    await setNotificationPreference(
      FAMILY_ID,
      BABY_ID,
      "medication",
      { inApp: false },
      USER_ID,
    );

    expect(await isTypeMuted("other_baby", "medication")).toBe(false);
  });
});
