import { describe, expect, it } from "vitest";
import {
  prioritize,
  urgencyBucketFor,
  type PriorityInput,
} from "@/domain/priority/priority-engine";

const now = new Date("2026-08-10T14:00:00");

describe("urgencyBucketFor", () => {
  it("classifies a past due date as overdue", () => {
    expect(urgencyBucketFor("2026-08-09T14:00:00", now)).toBe("overdue");
  });
  it("classifies within the next hour as now", () => {
    expect(urgencyBucketFor("2026-08-10T14:30:00", now)).toBe("now");
  });
  it("classifies within 24h as today", () => {
    expect(urgencyBucketFor("2026-08-11T10:00:00", now)).toBe("today");
  });
  it("classifies further out as upcoming", () => {
    expect(urgencyBucketFor("2026-08-15T10:00:00", now)).toBe("upcoming");
  });
});

describe("prioritize", () => {
  const base: Omit<PriorityInput, "id" | "title" | "dueAt"> = {
    declaredPriority: "normal",
    hasMedicalSource: false,
  };

  it("ranks an overdue medical item above a distant non-medical one", () => {
    const items: PriorityInput[] = [
      {
        id: "distant",
        title: "Algo lejano",
        dueAt: "2026-08-20T14:00:00",
        ...base,
      },
      {
        id: "overdue-medical",
        title: "Examen vencido",
        dueAt: "2026-08-08T14:00:00",
        declaredPriority: "important",
        hasMedicalSource: true,
      },
    ];

    const [first] = prioritize(items, now);
    expect(first?.id).toBe("overdue-medical");
  });

  it("gives a higher score to 'important' than 'silent' at the same due date", () => {
    const dueAt = "2026-08-10T15:00:00";
    const [important, silent] = prioritize(
      [
        {
          id: "a",
          title: "Importante",
          dueAt,
          declaredPriority: "important",
          hasMedicalSource: false,
        },
        {
          id: "b",
          title: "Silenciosa",
          dueAt,
          declaredPriority: "silent",
          hasMedicalSource: false,
        },
      ],
      now,
    );
    expect(important!.score).toBeGreaterThan(silent!.score);
  });

  it("never lets urgency alone invent medical severity — score is purely operational ordering", () => {
    const items: PriorityInput[] = [
      { id: "x", title: "x", dueAt: "2026-08-10T14:10:00", ...base },
    ];
    const [result] = prioritize(items, now);
    // El score es un número de orden, no una probabilidad clínica —
    // no debe superar un techo arbitrario "creíble como gravedad".
    expect(result!.score).toBeLessThan(30);
  });

  it("fatigue penalty: does not penalize the first (most urgent) item of a repeated type", () => {
    const items: PriorityInput[] = [
      {
        id: "first",
        title: "Primera dosis",
        dueAt: "2026-08-10T14:10:00",
        type: "medication",
        ...base,
      },
    ];
    const [result] = prioritize(items, now);
    // Sin penalización, el score debe coincidir con un ítem sin `type`
    // en las mismas condiciones (mismo dueAt/prioridad/fuente).
    const [unTyped] = prioritize(
      [{ id: "u", title: "u", dueAt: "2026-08-10T14:10:00", ...base }],
      now,
    );
    expect(result!.score).toBeCloseTo(unTyped!.score, 5);
  });

  it("fatigue penalty: a second same-type reminder scores lower than the first, avoiding over-notification", () => {
    const items: PriorityInput[] = [
      {
        id: "earlier",
        title: "Medicación 8am",
        dueAt: "2026-08-10T14:05:00",
        type: "medication",
        ...base,
      },
      {
        id: "later",
        title: "Medicación 2pm",
        dueAt: "2026-08-10T14:10:00",
        type: "medication",
        ...base,
      },
    ];
    const prioritized = prioritize(items, now);
    const earlier = prioritized.find((p) => p.id === "earlier")!;
    const later = prioritized.find((p) => p.id === "later")!;
    expect(earlier.score).toBeGreaterThan(later.score);
  });

  it("pinning boosts an item's score without affecting unpinned items", () => {
    const dueAt = "2026-08-10T15:00:00";
    const [pinned, unpinned] = prioritize(
      [
        { id: "pinned", title: "Fijado", dueAt, ...base, pinned: true },
        { id: "unpinned", title: "Sin fijar", dueAt, ...base },
      ],
      now,
    );
    expect(pinned!.id).toBe("pinned");
    expect(pinned!.score).toBeGreaterThan(unpinned!.score);
  });

  it("fatigue penalty: never groups items of different types together", () => {
    const items: PriorityInput[] = [
      { id: "a", title: "a", dueAt: "2026-08-10T14:10:00", type: "medication", ...base },
      { id: "b", title: "b", dueAt: "2026-08-10T14:10:00", type: "exam", ...base },
    ];
    const prioritized = prioritize(items, now);
    // Ambos son el "primero" de su propio tipo — mismo score, ninguno penalizado.
    expect(prioritized[0]!.score).toBeCloseTo(prioritized[1]!.score, 5);
  });
});
