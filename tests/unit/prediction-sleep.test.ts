import { describe, expect, it } from "vitest";
import {
  predictNextSleepEvent,
  type CompletedSleepSession,
} from "@/domain/prediction/sleep";

const now = new Date("2026-08-10T14:00:00");

function session(
  startedAt: string,
  endedAt: string,
  kind: "nap" | "night" = "nap",
): CompletedSleepSession {
  return { startedAt, endedAt, kind };
}

describe("predictNextSleepEvent — sin sesión activa (próximo sueño)", () => {
  it("returns null with fewer than 2 wake windows (insufficient data)", () => {
    const result = predictNextSleepEvent({
      completedSessions: [session("2026-08-10T09:00:00", "2026-08-10T10:00:00")],
      now,
    });
    expect(result).toBeNull();
  });

  it("predicts a window based on the median wake window of recent naps", () => {
    // Ventanas de vigilia consistentes de ~90 min entre siestas.
    const completedSessions: CompletedSleepSession[] = [
      session("2026-08-09T08:00:00", "2026-08-09T09:00:00"),
      session("2026-08-09T10:30:00", "2026-08-09T11:30:00"), // vigilia: 90 min
      session("2026-08-09T13:00:00", "2026-08-09T13:45:00"), // vigilia: 90 min
      session("2026-08-09T15:15:00", "2026-08-09T16:00:00"), // vigilia: 90 min
      session("2026-08-10T12:00:00", "2026-08-10T12:30:00"),
    ];

    const result = predictNextSleepEvent({ completedSessions, now });

    expect(result).not.toBeNull();
    expect(result?.kind).toBe("next_sleep_start");
    expect(result?.dataLevel).toBe("moderate");
    // La última sesión terminó a las 12:30; +90min = 14:00, dentro de la ventana esperada.
    const start = new Date(result!.windowStart);
    expect(start.getHours()).toBe(13);
  });

  it("discards a prediction that would fall too far in the past", () => {
    const completedSessions: CompletedSleepSession[] = [
      session("2026-08-01T08:00:00", "2026-08-01T09:00:00"),
      session("2026-08-01T10:00:00", "2026-08-01T11:00:00"),
      session("2026-08-01T12:00:00", "2026-08-01T13:00:00"),
    ];

    const result = predictNextSleepEvent({ completedSessions, now });
    expect(result).toBeNull();
  });

  it("ignores absurd gaps (>18h) as wake windows, e.g. missing a day of data", () => {
    const completedSessions: CompletedSleepSession[] = [
      session("2026-08-08T08:00:00", "2026-08-08T09:00:00"),
      // gap enorme hasta el siguiente registro — no debe contar como ventana de vigilia real
      session("2026-08-10T08:00:00", "2026-08-10T09:00:00"),
      session("2026-08-10T10:30:00", "2026-08-10T11:00:00"),
      session("2026-08-10T12:30:00", "2026-08-10T13:00:00"),
    ];

    const result = predictNextSleepEvent({ completedSessions, now });
    // Solo quedan 2 ventanas válidas (90 min cada una) tras filtrar el hueco de 2 días.
    expect(result?.sampleSize).toBe(2);
  });
});

describe("predictNextSleepEvent — con sesión activa (hora de despertar)", () => {
  it("returns null with fewer than 2 same-kind historical durations", () => {
    const result = predictNextSleepEvent({
      completedSessions: [session("2026-08-09T08:00:00", "2026-08-09T09:00:00")],
      now,
      activeSession: { startedAt: "2026-08-10T13:00:00", kind: "nap" },
    });
    expect(result).toBeNull();
  });

  it("predicts wake-up time from the median duration of same-kind sessions", () => {
    const completedSessions: CompletedSleepSession[] = [
      session("2026-08-08T13:00:00", "2026-08-08T14:00:00", "nap"), // 60 min
      session("2026-08-09T13:00:00", "2026-08-09T14:00:00", "nap"), // 60 min
      session("2026-08-07T20:00:00", "2026-08-08T06:00:00", "night"), // no debe contar (kind distinto)
    ];

    const result = predictNextSleepEvent({
      completedSessions,
      now,
      activeSession: { startedAt: "2026-08-10T13:00:00", kind: "nap" },
    });

    expect(result).not.toBeNull();
    expect(result?.kind).toBe("wake_up");
    expect(result?.sampleSize).toBe(2);
    const wakeAt = new Date(result!.windowStart);
    // 13:00 + 60min = 14:00, ventana empieza 15 min antes: 13:45.
    expect(wakeAt.getHours()).toBe(13);
    expect(wakeAt.getMinutes()).toBe(45);
  });
});
