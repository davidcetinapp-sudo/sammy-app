import { afterEach, describe, expect, it, vi } from "vitest";
import { extractCryScore, TARGET_CATEGORIES } from "@/lib/cry-detection/yamnet-provider";
import type { AudioClassifierResult } from "@mediapipe/tasks-audio";

function makeResult(
  categories: { categoryName: string; score: number }[],
): AudioClassifierResult[] {
  return [
    {
      classifications: [
        {
          categories: categories.map((c, index) => ({
            categoryName: c.categoryName,
            score: c.score,
            index,
            displayName: c.categoryName,
          })),
          headIndex: 0,
          headName: "scores",
        },
      ],
    },
  ];
}

/**
 * M9-P1-a (ADR-016): `extractCryScore()` es la única lógica pura de
 * `yamnet-provider.ts` — el resto (captura de micrófono, WASM, el
 * modelo en sí) depende de Web Audio API, que jsdom no implementa
 * (misma limitación ya documentada para el Web Audio de Calma,
 * ADR-013) — no se puede probar de verdad fuera de un navegador real.
 */
describe("extractCryScore", () => {
  it("returns the score for the target category when present", () => {
    const results = makeResult([
      { categoryName: "Speech", score: 0.1 },
      { categoryName: "Baby cry, infant cry", score: 0.82 },
    ]);
    expect(extractCryScore(results)).toBe(0.82);
  });

  it("returns 0 when no target category is present", () => {
    const results = makeResult([
      { categoryName: "Speech", score: 0.9 },
      { categoryName: "Music", score: 0.4 },
    ]);
    expect(extractCryScore(results)).toBe(0);
  });

  it("returns the higher score across the two target categories", () => {
    const results = makeResult([
      { categoryName: "Crying, sobbing", score: 0.6 },
      { categoryName: "Baby cry, infant cry", score: 0.75 },
    ]);
    expect(extractCryScore(results)).toBe(0.75);
  });

  it("returns 0 for empty results", () => {
    expect(extractCryScore([])).toBe(0);
  });

  it("TARGET_CATEGORIES matches the exact YAMNet AudioSet display names (case/punctuation-sensitive)", () => {
    // `categoryAllowlist`/la comparación en extractCryScore son exactas
    // — un typo aquí filtraría todo en silencio. Confirmado contra
    // yamnet_class_map.csv real (índices 19 y 20).
    expect(TARGET_CATEGORIES).toEqual(["Baby cry, infant cry", "Crying, sobbing"]);
  });
});

describe("YamnetCryDetectionProvider.isSupported", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    // @ts-expect-error -- limpieza de un stub agregado en el propio test
    delete window.AudioContext;
  });

  it("is false when the browser lacks AudioContext", async () => {
    // @ts-expect-error -- simula un navegador sin soporte
    delete window.AudioContext;
    const { yamnetCryDetectionProvider } =
      await import("@/lib/cry-detection/yamnet-provider");
    expect(yamnetCryDetectionProvider.isSupported()).toBe(false);
  });

  it("is true when AudioContext, getUserMedia and WebAssembly are all present", async () => {
    // @ts-expect-error -- stub mínimo, no se instancia de verdad
    window.AudioContext = class {};
    vi.stubGlobal("navigator", {
      ...navigator,
      mediaDevices: { getUserMedia: vi.fn() },
    });
    const { yamnetCryDetectionProvider } =
      await import("@/lib/cry-detection/yamnet-provider");
    expect(yamnetCryDetectionProvider.isSupported()).toBe(true);
  });
});
