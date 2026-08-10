import { describe, expect, it } from "vitest";
import { computeTodayStats } from "@/domain/timeline/today-stats";
import type { TimelineItem } from "@/domain/timeline/types";

function envelope(id: string) {
  return {
    id,
    createdAt: "2026-08-10T00:00:00.000Z",
    updatedAt: "2026-08-10T00:00:00.000Z",
    createdBy: "user_1",
    deviceId: "device_1",
    syncStatus: "local" as const,
    version: 1,
    familyId: "fam_1",
    babyId: "baby_1",
  };
}

const now = new Date("2026-08-10T20:00:00");

describe("computeTodayStats", () => {
  it("sums completed sleep sessions from today only", () => {
    const items: TimelineItem[] = [
      {
        kind: "sleep",
        at: "2026-08-10T10:00:00",
        record: {
          ...envelope("s1"),
          kind: "nap",
          startedAt: "2026-08-10T10:00:00",
          endedAt: "2026-08-10T11:30:00",
        },
      },
      // de ayer — no debe contar
      {
        kind: "sleep",
        at: "2026-08-09T10:00:00",
        record: {
          ...envelope("s2"),
          kind: "night",
          startedAt: "2026-08-09T20:00:00",
          endedAt: "2026-08-10T06:00:00",
        },
      },
    ];

    expect(computeTodayStats(items, now).sleepMinutes).toBe(90);
  });

  it("counts an in-progress sleep session up to `now`", () => {
    const items: TimelineItem[] = [
      {
        kind: "sleep",
        at: "2026-08-10T19:30:00",
        record: {
          ...envelope("s1"),
          kind: "nap",
          startedAt: "2026-08-10T19:30:00",
          // sin endedAt: sigue en curso
        },
      },
    ];

    expect(computeTodayStats(items, now).sleepMinutes).toBe(30);
  });

  it("counts feedings, diapers and pumping independently", () => {
    const items: TimelineItem[] = [
      {
        kind: "feeding",
        at: "2026-08-10T09:00:00",
        record: {
          ...envelope("f1"),
          method: "breastfeeding",
          startedAt: "2026-08-10T09:00:00",
        },
      },
      {
        kind: "diaper",
        at: "2026-08-10T09:30:00",
        record: { ...envelope("d1"), type: "wet", occurredAt: "2026-08-10T09:30:00" },
      },
      {
        kind: "diaper",
        at: "2026-08-10T12:00:00",
        record: { ...envelope("d2"), type: "dirty", occurredAt: "2026-08-10T12:00:00" },
      },
      {
        kind: "pumping",
        at: "2026-08-10T13:00:00",
        record: { ...envelope("p1"), side: "left", startedAt: "2026-08-10T13:00:00" },
      },
    ];

    const stats = computeTodayStats(items, now);
    expect(stats.feedingCount).toBe(1);
    expect(stats.diaperCount).toBe(2);
    expect(stats.pumpingCount).toBe(1);
  });

  it("returns all zeros for an empty timeline", () => {
    expect(computeTodayStats([], now)).toEqual({
      sleepMinutes: 0,
      feedingCount: 0,
      diaperCount: 0,
      pumpingCount: 0,
    });
  });
});
