import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const verifyIdTokenMock = vi.fn();
const caregiverGetMock = vi.fn();
const subscriptionsGetMock = vi.fn();
const sendWebPushMock = vi.fn();

let pushConfigured = true;
let adminConfigured = true;

vi.mock("@/lib/push/web-push-client", () => ({
  isPushConfigured: () => pushConfigured,
  sendWebPush: (...args: unknown[]) => sendWebPushMock(...args),
}));

vi.mock("@/lib/firebase/admin", () => ({
  getAdminAuthOrNull: () =>
    adminConfigured ? { verifyIdToken: (t: string) => verifyIdTokenMock(t) } : null,
  getAdminFirestoreOrNull: () =>
    adminConfigured
      ? {
          collection: (name: string) => {
            if (name === "caregivers") {
              return { doc: () => ({ get: caregiverGetMock }) };
            }
            if (name === "pushSubscriptions") {
              return { where: () => ({ get: subscriptionsGetMock }) };
            }
            throw new Error(`unexpected collection ${name}`);
          },
        }
      : null,
}));

function makeRequest(body: unknown, hasAuth = true): NextRequest {
  return new NextRequest("http://localhost/api/push/notify", {
    method: "POST",
    headers: hasAuth ? { authorization: "Bearer valid-token" } : {},
    body: JSON.stringify(body),
  });
}

function fakeSubscriptionDoc(uid: string, deleteMock = vi.fn()) {
  return {
    get: (field: string) => (field === "uid" ? uid : undefined),
    data: () => ({
      uid,
      endpoint: `https://push.example/${uid}`,
      keys: { p256dh: "p", auth: "a" },
    }),
    ref: { delete: deleteMock },
  };
}

const VALID_BODY = { familyId: "fam_1", title: "SAMMY", body: "Nuevo recordatorio" };

/**
 * M7-P1-a: `/api/push/notify` es el endpoint que `src/sync/transport.ts`
 * llama después de sincronizar un `ReminderRecord`. Prueba: auth,
 * membresía, exclusión del propio autor, y poda de suscripciones
 * expiradas (404/410) sin tocar las que fallan por un error
 * transitorio.
 */
describe("POST /api/push/notify", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    pushConfigured = true;
    adminConfigured = true;
    verifyIdTokenMock.mockResolvedValue({ uid: "author_uid" });
    caregiverGetMock.mockResolvedValue({ exists: true });
    subscriptionsGetMock.mockResolvedValue({ docs: [] });
    sendWebPushMock.mockResolvedValue({ ok: true });
  });

  it("returns 503 when VAPID is not configured", async () => {
    pushConfigured = false;
    const { POST } = await import("@/app/api/push/notify/route");

    const response = await POST(makeRequest(VALID_BODY));

    expect(response.status).toBe(503);
  });

  it("returns 401 without a valid token", async () => {
    const { POST } = await import("@/app/api/push/notify/route");

    const response = await POST(makeRequest(VALID_BODY, false));

    expect(response.status).toBe(401);
  });

  it("returns 400 for a malformed body", async () => {
    const { POST } = await import("@/app/api/push/notify/route");

    const response = await POST(makeRequest({ familyId: "fam_1" }));

    expect(response.status).toBe(400);
  });

  it("returns 403 when the caller is not a member of the family", async () => {
    caregiverGetMock.mockResolvedValueOnce({ exists: false });
    const { POST } = await import("@/app/api/push/notify/route");

    const response = await POST(makeRequest(VALID_BODY));

    expect(response.status).toBe(403);
    expect(subscriptionsGetMock).not.toHaveBeenCalled();
  });

  it("notifies every OTHER caregiver's subscription, never the author's own", async () => {
    subscriptionsGetMock.mockResolvedValueOnce({
      docs: [fakeSubscriptionDoc("author_uid"), fakeSubscriptionDoc("other_uid")],
    });
    const { POST } = await import("@/app/api/push/notify/route");

    const response = await POST(makeRequest(VALID_BODY));
    const json = (await response.json()) as { ok: boolean; sent: number; total: number };

    expect(response.status).toBe(200);
    expect(json).toEqual({ ok: true, sent: 1, total: 1 });
    expect(sendWebPushMock).toHaveBeenCalledTimes(1);
    expect(sendWebPushMock).toHaveBeenCalledWith(
      { endpoint: "https://push.example/other_uid", keys: { p256dh: "p", auth: "a" } },
      { title: "SAMMY", body: "Nuevo recordatorio", url: undefined },
    );
  });

  it("deletes an expired subscription but keeps one that only failed transitorily", async () => {
    const deleteExpired = vi.fn();
    const deleteFlaky = vi.fn();
    subscriptionsGetMock.mockResolvedValueOnce({
      docs: [
        fakeSubscriptionDoc("expired_uid", deleteExpired),
        fakeSubscriptionDoc("flaky_uid", deleteFlaky),
      ],
    });
    sendWebPushMock
      .mockResolvedValueOnce({ ok: false, expired: true, error: "Gone" })
      .mockResolvedValueOnce({ ok: false, expired: false, error: "ECONNRESET" });

    const { POST } = await import("@/app/api/push/notify/route");
    const response = await POST(makeRequest(VALID_BODY));
    const json = (await response.json()) as { sent: number; total: number };

    expect(response.status).toBe(200);
    expect(json).toEqual({ ok: true, sent: 0, total: 2 });
    expect(deleteExpired).toHaveBeenCalledTimes(1);
    expect(deleteFlaky).not.toHaveBeenCalled();
  });
});
