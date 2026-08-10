import { describe, expect, it } from "vitest";
import { predictNextFeeding } from "@/domain/prediction/feeding";

const now = new Date("2026-08-10T14:00:00");

describe("predictNextFeeding", () => {
  it("returns null with fewer than 3 events (needs at least 2 intervals)", () => {
    const result = predictNextFeeding(
      [{ startedAt: "2026-08-10T10:00:00" }, { startedAt: "2026-08-10T12:00:00" }],
      now,
    );
    expect(result).toBeNull();
  });

  it("predicts the next feeding from a consistent ~2h interval", () => {
    const events = [
      { startedAt: "2026-08-10T06:00:00" },
      { startedAt: "2026-08-10T08:00:00" },
      { startedAt: "2026-08-10T10:00:00" },
      { startedAt: "2026-08-10T12:00:00" },
    ];

    const result = predictNextFeeding(events, now);

    expect(result).not.toBeNull();
    expect(result?.averageIntervalMinutes).toBe(120);
    // Última alimentación 12:00 + 120min = 14:00.
    expect(new Date(result!.windowStart).getHours()).toBe(13);
  });

  it("ignores absurd gaps (>12h) when computing intervals", () => {
    const events = [
      { startedAt: "2026-08-08T06:00:00" },
      { startedAt: "2026-08-10T06:00:00" }, // hueco de 2 días — descartado
      { startedAt: "2026-08-10T08:00:00" },
      { startedAt: "2026-08-10T10:00:00" },
    ];

    const result = predictNextFeeding(events, now);
    expect(result?.sampleSize).toBe(2);
  });

  it("discards stale predictions far in the past", () => {
    const events = [
      { startedAt: "2026-08-01T06:00:00" },
      { startedAt: "2026-08-01T08:00:00" },
      { startedAt: "2026-08-01T10:00:00" },
    ];
    const result = predictNextFeeding(events, now);
    expect(result).toBeNull();
  });
});
