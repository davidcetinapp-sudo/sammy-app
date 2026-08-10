import { describe, expect, it } from "vitest";
import { buildDailySummary } from "@/domain/summary/daily-summary";

describe("buildDailySummary", () => {
  it("separates registered stats from indicated (medical-source) pending items", () => {
    const summary = buildDailySummary(
      { sleepMinutes: 120, feedingCount: 3, diaperCount: 4, pumpingCount: 0 },
      [
        {
          id: "r1",
          title: "Registrar peso",
          dueAt: "2026-08-11T00:00:00",
          hasMedicalSource: true,
        },
        {
          id: "r2",
          title: "Tarea organizativa",
          dueAt: "2026-08-11T00:00:00",
          hasMedicalSource: false,
        },
      ],
      { nextSleep: null, nextFeeding: null },
    );

    expect(summary.registered.sleepMinutes).toBe(120);
    expect(summary.indicated).toHaveLength(1);
    expect(summary.indicated[0]?.id).toBe("r1");
  });

  it("carries predictions through untouched as 'estimated'", () => {
    const fakePrediction = {
      kind: "next_sleep_start" as const,
      windowStart: "2026-08-10T15:00:00",
      windowEnd: "2026-08-10T15:30:00",
      confidence: 0.7,
      dataLevel: "moderate" as const,
      explanation: "test",
      sampleSize: 5,
    };

    const summary = buildDailySummary(
      { sleepMinutes: 0, feedingCount: 0, diaperCount: 0, pumpingCount: 0 },
      [],
      { nextSleep: fakePrediction, nextFeeding: null },
    );

    expect(summary.estimated.nextSleep).toEqual(fakePrediction);
    expect(summary.estimated.nextFeeding).toBeNull();
  });

  it("never invents indicated items from thin air — empty pending list stays empty", () => {
    const summary = buildDailySummary(
      { sleepMinutes: 0, feedingCount: 0, diaperCount: 0, pumpingCount: 0 },
      [],
      { nextSleep: null, nextFeeding: null },
    );
    expect(summary.indicated).toEqual([]);
  });
});
