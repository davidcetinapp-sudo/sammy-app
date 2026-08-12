import { describe, expect, it } from "vitest";
import { evaluateAchievements } from "@/domain/companion/evaluate-achievements";

const BASE = {
  totalEntries: 0,
  daysWithActivity: [] as string[],
  distinctCategoriesUsed: 0,
  totalReminders: 0,
  pendingReminders: 0,
};

/**
 * Sección 39 del master doc ("ACOMPAÑANTE / GAMIFICACIÓN"): lógica
 * pura, sin IO — `use-companion.ts` agrega las señales reales desde
 * Dexie, esto solo decide qué logros corresponden dado ese resumen.
 */
describe("evaluateAchievements", () => {
  it("unlocks nothing with zero activity", () => {
    expect(evaluateAchievements(BASE)).toEqual([]);
  });

  it("unlocks first_entry as soon as there is one entry", () => {
    const result = evaluateAchievements({ ...BASE, totalEntries: 1 });
    expect(result).toContain("first_entry");
  });

  it("unlocks week_streak only with 7 consecutive calendar days", () => {
    const sixDays = [
      "2026-08-01",
      "2026-08-02",
      "2026-08-03",
      "2026-08-04",
      "2026-08-05",
      "2026-08-06",
    ];
    expect(
      evaluateAchievements({ ...BASE, totalEntries: 6, daysWithActivity: sixDays }),
    ).not.toContain("week_streak");

    const sevenDays = [...sixDays, "2026-08-07"];
    expect(
      evaluateAchievements({ ...BASE, totalEntries: 7, daysWithActivity: sevenDays }),
    ).toContain("week_streak");
  });

  it("week_streak ignores order and duplicates in the input", () => {
    const shuffledWithDupes = [
      "2026-08-05",
      "2026-08-03",
      "2026-08-01",
      "2026-08-03", // duplicado
      "2026-08-07",
      "2026-08-02",
      "2026-08-06",
      "2026-08-04",
    ];
    expect(
      evaluateAchievements({
        ...BASE,
        totalEntries: 7,
        daysWithActivity: shuffledWithDupes,
      }),
    ).toContain("week_streak");
  });

  it("a gap breaks the streak — non-consecutive days never unlock week_streak", () => {
    const withGap = [
      "2026-08-01",
      "2026-08-02",
      "2026-08-03",
      "2026-08-05", // salta el 4
      "2026-08-06",
      "2026-08-07",
      "2026-08-08",
    ];
    expect(
      evaluateAchievements({ ...BASE, totalEntries: 7, daysWithActivity: withGap }),
    ).not.toContain("week_streak");
  });

  it("unlocks all_caught_up only when at least one reminder ever existed AND none are pending", () => {
    // Bug real encontrado en vivo (E2E mobile-safari): un usuario
    // nuevo sin ningún recordatorio jamás creado NO cuenta como
    // "al día" solo por tener 0 pendientes — nunca tuvo nada que
    // ponerse al día.
    expect(
      evaluateAchievements({
        ...BASE,
        totalEntries: 3,
        totalReminders: 0,
        pendingReminders: 0,
      }),
    ).not.toContain("all_caught_up");

    expect(
      evaluateAchievements({
        ...BASE,
        totalEntries: 3,
        totalReminders: 2,
        pendingReminders: 1,
      }),
    ).not.toContain("all_caught_up");

    expect(
      evaluateAchievements({
        ...BASE,
        totalEntries: 3,
        totalReminders: 2,
        pendingReminders: 0,
      }),
    ).toContain("all_caught_up");
  });

  it("unlocks explorer at 6+ distinct categories, not before", () => {
    expect(
      evaluateAchievements({ ...BASE, totalEntries: 5, distinctCategoriesUsed: 5 }),
    ).not.toContain("explorer");

    expect(
      evaluateAchievements({ ...BASE, totalEntries: 6, distinctCategoriesUsed: 6 }),
    ).toContain("explorer");
  });

  it("achievements are independent — several can unlock at once", () => {
    const result = evaluateAchievements({
      totalEntries: 10,
      daysWithActivity: [
        "2026-08-01",
        "2026-08-02",
        "2026-08-03",
        "2026-08-04",
        "2026-08-05",
        "2026-08-06",
        "2026-08-07",
      ],
      distinctCategoriesUsed: 6,
      totalReminders: 2,
      pendingReminders: 0,
    });
    expect(result).toEqual(
      expect.arrayContaining(["first_entry", "week_streak", "all_caught_up", "explorer"]),
    );
    expect(result).toHaveLength(4);
  });
});
