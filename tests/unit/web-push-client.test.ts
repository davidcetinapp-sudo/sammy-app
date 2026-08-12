import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const setVapidDetailsMock = vi.fn();
const sendNotificationMock = vi.fn();

vi.mock("web-push", () => ({
  default: {
    setVapidDetails: (...args: unknown[]) => setVapidDetailsMock(...args),
    sendNotification: (...args: unknown[]) => sendNotificationMock(...args),
  },
}));

const ORIGINAL_ENV = { ...process.env };

/**
 * M7-P1-a: `sendWebPush()` es el único punto que toca la librería
 * `web-push` real — se mockea completa (nunca manda una notificación
 * de verdad en test). Cubre el mismo patrón de "sin credenciales,
 * no-op" que `firestoreTransport`/Admin SDK, y la distinción
 * expired vs. error transitorio que decide si se borra la suscripción.
 */
describe("web-push-client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "test-public-key";
    process.env.VAPID_PRIVATE_KEY = "test-private-key";
    process.env.VAPID_SUBJECT = "mailto:test@example.com";
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  it("isPushConfigured is false when any of the three VAPID vars is missing", async () => {
    delete process.env.VAPID_SUBJECT;
    const { isPushConfigured } = await import("@/lib/push/web-push-client");
    expect(isPushConfigured()).toBe(false);
    expect(setVapidDetailsMock).not.toHaveBeenCalled();
  });

  it("isPushConfigured is true and configures web-push once all three are present", async () => {
    const { isPushConfigured } = await import("@/lib/push/web-push-client");
    expect(isPushConfigured()).toBe(true);
    expect(setVapidDetailsMock).toHaveBeenCalledWith(
      "mailto:test@example.com",
      "test-public-key",
      "test-private-key",
    );
  });

  it("sendWebPush returns ok:true on success", async () => {
    sendNotificationMock.mockResolvedValueOnce(undefined);
    const { sendWebPush } = await import("@/lib/push/web-push-client");

    const result = await sendWebPush(
      { endpoint: "https://push.example/abc", keys: { p256dh: "p", auth: "a" } },
      { title: "Título", body: "Cuerpo" },
    );

    expect(result).toEqual({ ok: true });
    expect(sendNotificationMock).toHaveBeenCalledTimes(1);
    const [, payload] = sendNotificationMock.mock.calls[0]!;
    expect(JSON.parse(payload as string)).toEqual({ title: "Título", body: "Cuerpo" });
  });

  it("classifies a 410 response as expired (subscription should be deleted, not retried)", async () => {
    sendNotificationMock.mockRejectedValueOnce(
      Object.assign(new Error("Gone"), { statusCode: 410 }),
    );
    const { sendWebPush } = await import("@/lib/push/web-push-client");

    const result = await sendWebPush(
      { endpoint: "https://push.example/dead", keys: { p256dh: "p", auth: "a" } },
      { title: "t", body: "b" },
    );

    expect(result).toEqual({ ok: false, expired: true, error: "Gone" });
  });

  it("classifies a network error as not-expired (transitory, no reason to delete)", async () => {
    sendNotificationMock.mockRejectedValueOnce(new Error("ECONNRESET"));
    const { sendWebPush } = await import("@/lib/push/web-push-client");

    const result = await sendWebPush(
      { endpoint: "https://push.example/flaky", keys: { p256dh: "p", auth: "a" } },
      { title: "t", body: "b" },
    );

    expect(result).toEqual({ ok: false, expired: false, error: "ECONNRESET" });
  });

  it("sendWebPush is a no-op error when VAPID is not configured", async () => {
    delete process.env.VAPID_PRIVATE_KEY;
    const { sendWebPush } = await import("@/lib/push/web-push-client");

    const result = await sendWebPush(
      { endpoint: "https://push.example/x", keys: { p256dh: "p", auth: "a" } },
      { title: "t", body: "b" },
    );

    expect(result).toEqual({
      ok: false,
      expired: false,
      error: "vapid_not_configured",
    });
    expect(sendNotificationMock).not.toHaveBeenCalled();
  });
});
