import { describe, expect, it } from "vitest";
import {
  currentTreatmentDay,
  parseDurationDays,
} from "@/domain/treatments/administration-progress";

describe("currentTreatmentDay", () => {
  it("returns 1 on the day the treatment started", () => {
    const now = new Date("2026-08-10T14:00:00");
    expect(currentTreatmentDay("2026-08-10T08:00:00", now)).toBe(1);
  });

  it("returns 3 two full days later", () => {
    const now = new Date("2026-08-12T14:00:00");
    expect(currentTreatmentDay("2026-08-10T08:00:00", now)).toBe(3);
  });
});

describe("parseDurationDays", () => {
  it("parses '5 días'", () => {
    expect(parseDurationDays("5 días")).toBe(5);
  });
  it("parses '5 dias' without accent", () => {
    expect(parseDurationDays("5 dias")).toBe(5);
  });
  it("parses '10d'", () => {
    expect(parseDurationDays("10d")).toBe(10);
  });
  it("returns null for free text it can't confidently parse", () => {
    expect(parseDurationDays("hasta que mejore")).toBeNull();
  });
  it("returns null when undefined", () => {
    expect(parseDurationDays(undefined)).toBeNull();
  });
});
