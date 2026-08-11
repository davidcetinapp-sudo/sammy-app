import { describe, expect, it } from "vitest";
import { isoToLocalInputValue, localInputValueToIso } from "@/lib/time/local-datetime";

describe("local-datetime conversion", () => {
  it("round-trips an ISO timestamp through the local input format", () => {
    const iso = new Date("2026-08-10T14:30:00.000Z").toISOString();
    const local = isoToLocalInputValue(iso);
    const backToIso = localInputValueToIso(local);

    // El round-trip preserva el instante (mismo epoch ms), aunque el
    // string local intermedio esté en la zona horaria del dispositivo.
    expect(new Date(backToIso).getTime()).toBe(new Date(iso).getTime());
  });

  it("produces the datetime-local input shape (YYYY-MM-DDTHH:mm)", () => {
    const iso = new Date("2026-08-10T14:30:00.000Z").toISOString();
    expect(isoToLocalInputValue(iso)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
