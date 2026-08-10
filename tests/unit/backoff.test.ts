import { describe, expect, it } from "vitest";
import { backoffDelayMs, isReadyToRetry } from "@/sync/backoff";

describe("backoffDelayMs", () => {
  it("has no delay before the first attempt", () => {
    expect(backoffDelayMs(0)).toBe(0);
  });

  it("doubles the delay on each attempt", () => {
    expect(backoffDelayMs(1)).toBe(2_000);
    expect(backoffDelayMs(2)).toBe(4_000);
    expect(backoffDelayMs(3)).toBe(8_000);
  });

  it("caps the delay at 5 minutes", () => {
    expect(backoffDelayMs(20)).toBe(5 * 60_000);
  });
});

describe("isReadyToRetry", () => {
  it("is ready immediately when there has been no previous attempt", () => {
    expect(isReadyToRetry(undefined, 0)).toBe(true);
  });

  it("is not ready before the backoff window elapses", () => {
    const lastAttempt = new Date("2026-08-10T10:00:00Z").toISOString();
    const now = new Date("2026-08-10T10:00:01Z"); // 1s later, needs 2s after attempt 1
    expect(isReadyToRetry(lastAttempt, 1, now)).toBe(false);
  });

  it("is ready once the backoff window elapses", () => {
    const lastAttempt = new Date("2026-08-10T10:00:00Z").toISOString();
    const now = new Date("2026-08-10T10:00:03Z"); // 3s later, needed 2s
    expect(isReadyToRetry(lastAttempt, 1, now)).toBe(true);
  });
});
