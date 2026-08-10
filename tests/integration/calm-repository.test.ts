import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import {
  createCalmSession,
  listCalmSessionsForBaby,
  updateCalmSession,
} from "@/db/repositories/calm-repository";

const FAMILY_ID = "fam_1";
const BABY_ID = "baby_1";
const USER_ID = "user_1";

describe("calm-repository", () => {
  beforeEach(async () => {
    await getDb().calmSessions.clear();
    await getDb().syncQueue.clear();
  });

  it("creates a session and lists it scoped to the baby", async () => {
    await createCalmSession(
      {
        familyId: FAMILY_ID,
        babyId: BABY_ID,
        soundId: "rain",
        startedAt: "2026-08-01T20:00:00.000Z",
      },
      USER_ID,
    );
    const other = await createCalmSession(
      {
        familyId: FAMILY_ID,
        babyId: "other_baby",
        soundId: "ocean",
        startedAt: "2026-08-01T20:00:00.000Z",
      },
      USER_ID,
    );

    const sessions = await listCalmSessionsForBaby(BABY_ID);
    expect(sessions).toHaveLength(1);
    expect(sessions.map((s) => s.id)).not.toContain(other.id);
  });

  it("records endedAt and feedback on the same session", async () => {
    const created = await createCalmSession(
      {
        familyId: FAMILY_ID,
        babyId: BABY_ID,
        soundId: "heartbeat",
        startedAt: "2026-08-01T20:00:00.000Z",
      },
      USER_ID,
    );

    await updateCalmSession(created.id, { endedAt: "2026-08-01T20:10:00.000Z" });
    await updateCalmSession(created.id, { helped: true });

    const [session] = await listCalmSessionsForBaby(BABY_ID);
    expect(session?.endedAt).toBe("2026-08-01T20:10:00.000Z");
    expect(session?.helped).toBe(true);
  });
});
