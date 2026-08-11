import { describe, expect, it } from "vitest";
import { buildConsultationReportContent } from "@/domain/reports/consultation-report";
import type { ConsultationSummary } from "@/ai/summary-engine";
import type { BabyRecord } from "@/db/schema";

const baby: BabyRecord = {
  id: "baby_1",
  familyId: "fam_1",
  name: "Samuel",
  stage: "infant",
  timezone: "America/Bogota",
  createdAt: "2026-08-01T00:00:00.000Z",
  updatedAt: "2026-08-01T00:00:00.000Z",
  createdBy: "user_1",
  deviceId: "device_1",
  syncStatus: "synced",
  version: 1,
};

function baseSummary(overrides: Partial<ConsultationSummary> = {}): ConsultationSummary {
  return {
    periodStart: "2026-07-01T00:00:00.000Z",
    periodEnd: "2026-08-01T00:00:00.000Z",
    registered: {
      sleepSessionsCount: 0,
      totalSleepMinutes: 0,
      feedingSessionsCount: 0,
      diaperEventsCount: 0,
      symptomEventsCount: 0,
      latestGrowth: null,
    },
    indicated: { activeTreatments: [], pendingInstructions: [], pendingExams: [] },
    notableSymptoms: [],
    ...overrides,
  };
}

describe("buildConsultationReportContent", () => {
  it("includes the baby's name and the period in the subtitle", () => {
    const report = buildConsultationReportContent(
      baby,
      baseSummary(),
      "2026-08-01T12:00:00.000Z",
    );
    expect(report.subtitle).toContain("Samuel");
    expect(report.title).toBe("Resumen para consulta");
  });

  it("always shows the provenance legend, since it always mixes registered and indicated data", () => {
    const report = buildConsultationReportContent(
      baby,
      baseSummary(),
      "2026-08-01T12:00:00.000Z",
    );
    expect(report.showProvenanceLegend).toBe(true);
  });

  it("labels registered stats with the 'registered' provenance", () => {
    const summary = baseSummary({
      registered: {
        sleepSessionsCount: 5,
        totalSleepMinutes: 300,
        feedingSessionsCount: 3,
        diaperEventsCount: 4,
        symptomEventsCount: 0,
        latestGrowth: null,
      },
    });
    const report = buildConsultationReportContent(
      baby,
      summary,
      "2026-08-01T12:00:00.000Z",
    );
    const registeredSection = report.sections.find((s) => s.title === "Registrado")!;
    expect(
      registeredSection.blocks.every(
        (b) => "provenance" in b && b.provenance === "registered",
      ),
    ).toBe(true);
    const sleepLine = registeredSection.blocks.find(
      (b) => "text" in b && b.text.includes("Sueño"),
    );
    expect(sleepLine).toBeDefined();
  });

  it("never invents an indicated item when there are none — shows an honest empty state", () => {
    const report = buildConsultationReportContent(
      baby,
      baseSummary(),
      "2026-08-01T12:00:00.000Z",
    );
    const indicatedSection = report.sections.find(
      (s) => s.title === "Indicado por profesionales",
    )!;
    expect(indicatedSection.blocks).toHaveLength(1);
    expect(indicatedSection.blocks[0]).toMatchObject({
      text: expect.stringContaining("No hay"),
    });
  });

  it("labels every indicated item (treatments/instructions/exams) with the 'indicated' provenance", () => {
    const summary = baseSummary({
      indicated: {
        activeTreatments: [
          {
            id: "t1",
            familyId: "fam_1",
            babyId: "baby_1",
            medicationName: "Amoxicilina",
            instructionText: "según indicación",
            doseText: "250mg",
            createdAt: "2026-08-01T00:00:00.000Z",
            updatedAt: "2026-08-01T00:00:00.000Z",
            createdBy: "user_1",
            deviceId: "device_1",
            syncStatus: "synced",
            version: 1,
          },
        ],
        pendingInstructions: [],
        pendingExams: [],
      },
    });
    const report = buildConsultationReportContent(
      baby,
      summary,
      "2026-08-01T12:00:00.000Z",
    );
    const indicatedSection = report.sections.find(
      (s) => s.title === "Indicado por profesionales",
    )!;
    expect(indicatedSection.blocks[0]).toMatchObject({ provenance: "indicated" });
    expect((indicatedSection.blocks[0] as { text: string }).text).toContain(
      "Amoxicilina",
    );
  });

  it("adds a notable-symptoms section only when there are notable symptoms", () => {
    const withoutSymptoms = buildConsultationReportContent(
      baby,
      baseSummary(),
      "2026-08-01T12:00:00.000Z",
    );
    expect(withoutSymptoms.sections.some((s) => s.title.includes("Síntomas"))).toBe(
      false,
    );

    const withSymptoms = buildConsultationReportContent(
      baby,
      baseSummary({
        notableSymptoms: [
          {
            id: "s1",
            familyId: "fam_1",
            babyId: "baby_1",
            occurredAt: "2026-07-15T00:00:00.000Z",
            type: "temperature",
            severity: "severe",
            createdAt: "2026-07-15T00:00:00.000Z",
            updatedAt: "2026-07-15T00:00:00.000Z",
            createdBy: "user_1",
            deviceId: "device_1",
            syncStatus: "synced",
            version: 1,
          },
        ],
      }),
      "2026-08-01T12:00:00.000Z",
    );
    expect(withSymptoms.sections.some((s) => s.title.includes("Síntomas"))).toBe(true);
  });
});
