import { describe, expect, it } from "vitest";
import { buildGrowthReportContent } from "@/domain/reports/growth-report";
import type { BabyRecord, GrowthMeasurementRecord } from "@/db/schema";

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

function measurement(
  id: string,
  measuredAt: string,
  weightKg?: number,
): GrowthMeasurementRecord {
  return { id, ...envelope, measuredAt, weightKg, provenance: { kind: "registered" } };
}

describe("buildGrowthReportContent", () => {
  it("sorts the table chronologically regardless of input order", () => {
    const report = buildGrowthReportContent(
      baby,
      [
        measurement("g2", "2026-08-01T00:00:00.000Z", 8.1),
        measurement("g1", "2026-07-01T00:00:00.000Z", 7.5),
      ],
      "2026-08-02T00:00:00.000Z",
    );
    const table = report.sections[1]!.blocks[0] as { rows: string[][] };
    expect(table.rows[0]![1]).toBe("7.5");
    expect(table.rows[1]![1]).toBe("8.1");
  });

  it("builds a weight chart only from measurements that have a weight", () => {
    const report = buildGrowthReportContent(
      baby,
      [
        measurement("g1", "2026-07-01T00:00:00.000Z", 7.5),
        measurement("g2", "2026-08-01T00:00:00.000Z"),
      ],
      "2026-08-02T00:00:00.000Z",
    );
    const chart = report.sections[0]!.blocks[0] as { points: { value: number }[] };
    expect(chart.points).toHaveLength(1);
    expect(chart.points[0]!.value).toBe(7.5);
  });

  it("never claims a provenance legend — every measurement here is simply registered data", () => {
    const report = buildGrowthReportContent(baby, [], "2026-08-02T00:00:00.000Z");
    expect(report.showProvenanceLegend).toBe(false);
  });

  it("shows an honest empty state with zero measurements", () => {
    const report = buildGrowthReportContent(baby, [], "2026-08-02T00:00:00.000Z");
    const table = report.sections[1]!.blocks[0] as { kind: string; text?: string };
    expect(table.kind).toBe("text");
    expect(table.text).toContain("Todavía no hay mediciones");
  });
});
