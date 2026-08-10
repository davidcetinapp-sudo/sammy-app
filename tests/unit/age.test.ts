import { describe, expect, it } from "vitest";
import { formatAge, greetingForNow } from "@/lib/age";

describe("formatAge", () => {
  it("formats a few days old as days", () => {
    const birth = new Date("2026-08-08T00:00:00");
    const now = new Date("2026-08-10T09:00:00");
    expect(formatAge(birth.toISOString(), now)).toBe("2 días · Día 3");
  });

  it("formats months old once past day 30", () => {
    const birth = new Date("2026-04-10T00:00:00");
    const now = new Date("2026-08-10T09:00:00");
    expect(formatAge(birth.toISOString(), now)).toBe("4 meses · Día 123");
  });

  it("formats years once past 2 years old", () => {
    const birth = new Date("2023-08-10T00:00:00");
    const now = new Date("2026-08-10T09:00:00");
    expect(formatAge(birth.toISOString(), now)).toContain("3 años");
  });

  it("handles a future due date (prenatal) without crashing", () => {
    const dueDate = new Date("2026-12-01T00:00:00");
    const now = new Date("2026-08-10T09:00:00");
    expect(formatAge(dueDate.toISOString(), now)).toBe("Aún no nace");
  });
});

describe("greetingForNow", () => {
  it("greets morning before noon", () => {
    expect(greetingForNow(new Date("2026-08-10T08:00:00"))).toBe("¡Buenos días!");
  });

  it("greets afternoon before 7pm", () => {
    expect(greetingForNow(new Date("2026-08-10T15:00:00"))).toBe("¡Buenas tardes!");
  });

  it("greets night after 7pm", () => {
    expect(greetingForNow(new Date("2026-08-10T21:00:00"))).toBe("¡Buenas noches!");
  });
});
