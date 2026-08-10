import { describe, expect, it } from "vitest";
import { buildConsultationSummary } from "@/ai/summary-engine";
import type {
  SleepSessionRecord,
  SymptomEventRecord,
  GrowthMeasurementRecord,
} from "@/db/schema";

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

describe("buildConsultationSummary", () => {
  it("computes total sleep minutes only from sessions that already ended", () => {
    const sleepSessions: SleepSessionRecord[] = [
      {
        id: "s1",
        ...envelope,
        kind: "night",
        startedAt: "2026-08-01T20:00:00.000Z",
        endedAt: "2026-08-02T06:00:00.000Z", // 600 min
      },
      {
        id: "s2",
        ...envelope,
        kind: "nap",
        startedAt: "2026-08-02T13:00:00.000Z", // en curso, sin endedAt
      },
    ];

    const summary = buildConsultationSummary({
      periodStart: "2026-08-01T00:00:00.000Z",
      periodEnd: "2026-08-02T23:59:59.000Z",
      sleepSessions,
      feedingSessions: [],
      diaperEvents: [],
      symptomEvents: [],
      growthMeasurements: [],
      activeTreatments: [],
      pendingInstructions: [],
      pendingExams: [],
    });

    expect(summary.registered.sleepSessionsCount).toBe(2);
    expect(summary.registered.totalSleepMinutes).toBe(600);
  });

  it("picks the most recent growth measurement as latestGrowth", () => {
    const growthMeasurements: GrowthMeasurementRecord[] = [
      {
        id: "g1",
        ...envelope,
        measuredAt: "2026-07-01T00:00:00.000Z",
        weightKg: 7.5,
        provenance: { kind: "registered" },
      },
      {
        id: "g2",
        ...envelope,
        measuredAt: "2026-08-01T00:00:00.000Z",
        weightKg: 8.1,
        provenance: { kind: "registered" },
      },
    ];

    const summary = buildConsultationSummary({
      periodStart: "2026-07-01T00:00:00.000Z",
      periodEnd: "2026-08-01T23:59:59.000Z",
      sleepSessions: [],
      feedingSessions: [],
      diaperEvents: [],
      symptomEvents: [],
      growthMeasurements,
      activeTreatments: [],
      pendingInstructions: [],
      pendingExams: [],
    });

    expect(summary.registered.latestGrowth?.id).toBe("g2");
  });

  it("separates notable (moderate/severe) symptoms from mild ones without discarding either", () => {
    const symptomEvents: SymptomEventRecord[] = [
      {
        id: "sym1",
        ...envelope,
        occurredAt: "2026-08-01T00:00:00.000Z",
        type: "cough",
        severity: "mild",
      },
      {
        id: "sym2",
        ...envelope,
        occurredAt: "2026-08-01T00:00:00.000Z",
        type: "temperature",
        severity: "severe",
      },
    ];

    const summary = buildConsultationSummary({
      periodStart: "2026-08-01T00:00:00.000Z",
      periodEnd: "2026-08-02T00:00:00.000Z",
      sleepSessions: [],
      feedingSessions: [],
      diaperEvents: [],
      symptomEvents,
      growthMeasurements: [],
      activeTreatments: [],
      pendingInstructions: [],
      pendingExams: [],
    });

    expect(summary.registered.symptomEventsCount).toBe(2);
    expect(summary.notableSymptoms.map((s) => s.id)).toEqual(["sym2"]);
  });

  it("never invents indicated items — passes active treatments/instructions/exams through untouched", () => {
    const summary = buildConsultationSummary({
      periodStart: "2026-08-01T00:00:00.000Z",
      periodEnd: "2026-08-02T00:00:00.000Z",
      sleepSessions: [],
      feedingSessions: [],
      diaperEvents: [],
      symptomEvents: [],
      growthMeasurements: [],
      activeTreatments: [],
      pendingInstructions: [],
      pendingExams: [],
    });

    expect(summary.indicated.activeTreatments).toEqual([]);
    expect(summary.indicated.pendingInstructions).toEqual([]);
    expect(summary.indicated.pendingExams).toEqual([]);
  });
});
