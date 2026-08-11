import { describe, expect, it } from "vitest";
import { stripNullLikeStrings } from "@/ai/document-extractor";

/**
 * M6-P1-a: confirmado en vivo contra Gemini real que el modelo a
 * veces escribe basura tipo ":null" en vez de omitir un campo
 * opcional — ver el comentario en document-extractor.ts.
 */
describe("stripNullLikeStrings", () => {
  it("replaces literal ':null' with undefined", () => {
    expect(stripNullLikeStrings(":null")).toBeUndefined();
  });

  it("replaces common null-like variants case-insensitively", () => {
    for (const variant of ["null", "NULL", "None", "n/a", "N/A", "undefined"]) {
      expect(stripNullLikeStrings(variant)).toBeUndefined();
    }
  });

  it("leaves real content untouched", () => {
    expect(stripNullLikeStrings("Hospital San Rafael")).toBe("Hospital San Rafael");
  });

  it("walks nested objects and arrays", () => {
    const input = {
      institution: ":null",
      professional: { name: "Ana Gómez", specialty: "null" },
      medications: [{ name: "Acetaminofén", doseText: "N/A" }],
    };
    expect(stripNullLikeStrings(input)).toEqual({
      institution: undefined,
      professional: { name: "Ana Gómez", specialty: undefined },
      medications: [{ name: "Acetaminofén", doseText: undefined }],
    });
  });

  it("leaves non-string values untouched", () => {
    expect(stripNullLikeStrings(42)).toBe(42);
    expect(stripNullLikeStrings(null)).toBeNull();
    expect(stripNullLikeStrings(true)).toBe(true);
  });
});
