import { describe, expect, it } from "vitest";
import { buildFollowupReportContent } from "@/domain/reports/followup-report";
import type {
  BabyRecord,
  ExamRecord,
  MedicalInstructionRecord,
  TreatmentRecord,
} from "@/db/schema";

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

describe("buildFollowupReportContent", () => {
  it("separates active treatments from finished ones", () => {
    const treatments: TreatmentRecord[] = [
      { id: "t1", ...envelope, medicationName: "Activo", instructionText: "x" },
      {
        id: "t2",
        ...envelope,
        medicationName: "Terminado",
        instructionText: "x",
        endedAt: "2026-07-01T00:00:00.000Z",
      },
    ];
    const report = buildFollowupReportContent(
      baby,
      [],
      treatments,
      [],
      "2026-08-01T00:00:00.000Z",
    );

    const pending = report.sections.find((s) => s.title === "Pendiente")!;
    const completed = report.sections.find((s) => s.title === "Completado")!;
    expect((pending.blocks[0] as { text: string }).text).toContain("Activo");
    expect((completed.blocks[0] as { text: string }).text).toContain("Terminado");
  });

  it("separates reviewed exams from everything still in progress", () => {
    const exams: ExamRecord[] = [
      { id: "e1", ...envelope, name: "Hemograma", status: "requested" },
      { id: "e2", ...envelope, name: "Uroanálisis", status: "reviewed" },
    ];
    const report = buildFollowupReportContent(
      baby,
      [],
      [],
      exams,
      "2026-08-01T00:00:00.000Z",
    );

    const pending = report.sections.find((s) => s.title === "Pendiente")!;
    const completed = report.sections.find((s) => s.title === "Completado")!;
    expect((pending.blocks[0] as { text: string }).text).toContain("Hemograma");
    expect((completed.blocks[0] as { text: string }).text).toContain("Uroanálisis");
  });

  it("lists every instruction regardless of dueDate — the schema has no completion flag for instructions", () => {
    const instructions: MedicalInstructionRecord[] = [
      { id: "i1", ...envelope, text: "Control en 7 días", type: "follow_up" },
    ];
    const report = buildFollowupReportContent(
      baby,
      instructions,
      [],
      [],
      "2026-08-01T00:00:00.000Z",
    );
    const section = report.sections.find((s) => s.title === "Indicaciones registradas")!;
    expect((section.blocks[0] as { text: string }).text).toContain("Control en 7 días");
  });

  it("shows an honest empty state per category instead of an empty section", () => {
    const report = buildFollowupReportContent(
      baby,
      [],
      [],
      [],
      "2026-08-01T00:00:00.000Z",
    );
    for (const section of report.sections) {
      expect(section.blocks.length).toBeGreaterThan(0);
    }
  });

  it("every treatment/exam item is labeled with the 'indicated' provenance — never invented by SAMMY", () => {
    const treatments: TreatmentRecord[] = [
      { id: "t1", ...envelope, medicationName: "Activo", instructionText: "x" },
    ];
    const report = buildFollowupReportContent(
      baby,
      [],
      treatments,
      [],
      "2026-08-01T00:00:00.000Z",
    );
    const pending = report.sections.find((s) => s.title === "Pendiente")!;
    expect(pending.blocks[0]).toMatchObject({ provenance: "indicated" });
  });
});
