import { describe, expect, it } from "vitest";
import { bestSound, computeSoundStats } from "@/domain/calm/favorite-ranking";
import type { CalmSessionRecord } from "@/db/schema";

const envelope = {
  familyId: "fam_1",
  babyId: "baby_1",
  createdAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-01T00:00:00.000Z",
  createdBy: "user_1",
  deviceId: "device_1",
  syncStatus: "synced" as const,
  version: 1,
};

function session(id: string, soundId: string, helped?: boolean): CalmSessionRecord {
  return { id, ...envelope, soundId, startedAt: "2026-08-01T20:00:00.000Z", helped };
}

describe("computeSoundStats", () => {
  it("groups sessions by sound and counts attempts vs. positive feedback", () => {
    const stats = computeSoundStats([
      session("s1", "rain", true),
      session("s2", "rain", true),
      session("s3", "rain", false),
      session("s4", "ocean"), // sin feedback
    ]);

    const rain = stats.find((s) => s.soundId === "rain")!;
    expect(rain.attempts).toBe(3);
    expect(rain.positiveResponses).toBe(2);
    expect(rain.helpfulRatio).toBeCloseTo(2 / 3);

    const ocean = stats.find((s) => s.soundId === "ocean")!;
    expect(ocean.attempts).toBe(1);
    expect(ocean.helpfulRatio).toBeNull(); // sin feedback, sin ratio
  });

  it("requires at least 2 feedback responses before computing a ratio — a single data point is not a preference", () => {
    const stats = computeSoundStats([session("s1", "heartbeat", true)]);
    expect(stats[0]!.helpfulRatio).toBeNull();
  });
});

describe("bestSound", () => {
  it("picks the sound with the highest helpful ratio", () => {
    const stats = computeSoundStats([
      session("s1", "rain", true),
      session("s2", "rain", false),
      session("s3", "ocean", true),
      session("s4", "ocean", true),
    ]);
    expect(bestSound(stats)).toBe("ocean");
  });

  it("returns null when no sound has enough feedback yet — never invents a favorite from thin air", () => {
    const stats = computeSoundStats([session("s1", "rain", true)]);
    expect(bestSound(stats)).toBeNull();
  });

  it("returns null for an empty history", () => {
    expect(bestSound(computeSoundStats([]))).toBeNull();
  });
});
