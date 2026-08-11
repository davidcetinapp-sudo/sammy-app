import { describe, expect, it } from "vitest";
import { describeAuthError } from "@/features/auth/login-form";

describe("describeAuthError", () => {
  it("translates known Firebase Auth error codes to Spanish, actionable messages", () => {
    expect(describeAuthError({ code: "auth/email-already-in-use" })).toMatch(
      /ya existe/i,
    );
    expect(describeAuthError({ code: "auth/wrong-password" })).toMatch(/incorrectos/i);
    expect(describeAuthError({ code: "auth/invalid-credential" })).toMatch(
      /incorrectos/i,
    );
    expect(describeAuthError({ code: "auth/weak-password" })).toMatch(/6 caracteres/i);
    expect(describeAuthError({ code: "auth/user-not-found" })).toMatch(/no encontramos/i);
    expect(describeAuthError({ code: "auth/too-many-requests" })).toMatch(/espera/i);
  });

  it("falls back to a generic message for unknown errors", () => {
    expect(describeAuthError({ code: "auth/some-new-code" })).toMatch(
      /intenta de nuevo/i,
    );
    expect(describeAuthError(new Error("network down"))).toMatch(/intenta de nuevo/i);
    expect(describeAuthError(null)).toMatch(/intenta de nuevo/i);
  });
});
