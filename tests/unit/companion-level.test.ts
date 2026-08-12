import { describe, expect, it } from "vitest";
import { computeLevel, computeXp } from "@/domain/companion/level";

describe("companion level/XP (cosmético, sección 39)", () => {
  it("computeXp combines achievements and active days linearly", () => {
    expect(computeXp(0, 0)).toBe(0);
    expect(computeXp(1, 0)).toBe(50);
    expect(computeXp(0, 1)).toBe(10);
    expect(computeXp(2, 3)).toBe(2 * 50 + 3 * 10);
  });

  it("computeLevel starts at level 1 with 0 XP", () => {
    expect(computeLevel(0)).toEqual({
      level: 1,
      xp: 0,
      xpIntoLevel: 0,
      xpForNextLevel: 100,
    });
  });

  it("computeLevel advances a level every 100 XP", () => {
    expect(computeLevel(99).level).toBe(1);
    expect(computeLevel(100).level).toBe(2);
    expect(computeLevel(250).level).toBe(3);
    expect(computeLevel(250).xpIntoLevel).toBe(50);
  });

  it("computeLevel never goes negative even with bad input", () => {
    expect(computeLevel(-50)).toEqual({
      level: 1,
      xp: 0,
      xpIntoLevel: 0,
      xpForNextLevel: 100,
    });
  });
});
