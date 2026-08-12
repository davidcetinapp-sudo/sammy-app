import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const verifyIdTokenMock = vi.fn();
const caregiverGetMock = vi.fn();
const subscriptionSetMock = vi.fn();
const subscriptionDeleteMock = vi.fn();

let adminAuthAvailable = true;

vi.mock("@/lib/firebase/admin", () => ({
  getAdminAuthOrNull: () =>
    adminAuthAvailable ? { verifyIdToken: (t: string) => verifyIdTokenMock(t) } : null,
  getAdminFirestoreOrNull: () => ({
    collection: (name: string) => {
      if (name === "caregivers") {
        return { doc: () => ({ get: caregiverGetMock }) };
      }
      if (name === "pushSubscriptions") {
        return {
          doc: () => ({ set: subscriptionSetMock, delete: subscriptionDeleteMock }),
        };
      }
      throw new Error(`unexpected collection ${name}`);
    },
  }),
}));

function makeRequest(
  method: string,
  body: unknown,
  headers: Record<string, string> = { authorization: "Bearer valid-token" },
): NextRequest {
  return new NextRequest("http://localhost/api/push/subscribe", {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const VALID_BODY = {
  subscription: {
    endpoint: "https://push.example/abc",
    keys: { p256dh: "p256dh-value", auth: "auth-value" },
  },
  familyId: "fam_1",
  babyId: "baby_1",
};

/**
 * M7-P1-a: `/api/push/subscribe` es la única forma en que el cliente
 * toca `pushSubscriptions` (la colección está `allow read, write: if
 * false` para el cliente directo en `firestore.rules`) — todo pasa
 * por aquí, verificado contra el ID token real y la membresía real de
 * la familia. Se mockea el Admin SDK completo.
 */
describe("POST/DELETE /api/push/subscribe", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminAuthAvailable = true;
    verifyIdTokenMock.mockResolvedValue({ uid: "user_1" });
    caregiverGetMock.mockResolvedValue({ exists: true });
    subscriptionSetMock.mockResolvedValue(undefined);
    subscriptionDeleteMock.mockResolvedValue(undefined);
  });

  it("returns 503 when the Admin SDK is not configured", async () => {
    adminAuthAvailable = false;
    const { POST } = await import("@/app/api/push/subscribe/route");

    const response = await POST(makeRequest("POST", VALID_BODY));

    expect(response.status).toBe(503);
  });

  it("returns 401 without an Authorization header", async () => {
    const { POST } = await import("@/app/api/push/subscribe/route");

    const response = await POST(makeRequest("POST", VALID_BODY, {}));

    expect(response.status).toBe(401);
    expect(verifyIdTokenMock).not.toHaveBeenCalled();
  });

  it("returns 401 when the ID token is invalid", async () => {
    verifyIdTokenMock.mockRejectedValueOnce(new Error("bad token"));
    const { POST } = await import("@/app/api/push/subscribe/route");

    const response = await POST(makeRequest("POST", VALID_BODY));

    expect(response.status).toBe(401);
  });

  it("returns 400 for a malformed body", async () => {
    const { POST } = await import("@/app/api/push/subscribe/route");

    const response = await POST(makeRequest("POST", { familyId: "fam_1" }));

    expect(response.status).toBe(400);
  });

  it("returns 403 when the caller is not a member of the family", async () => {
    caregiverGetMock.mockResolvedValueOnce({ exists: false });
    const { POST } = await import("@/app/api/push/subscribe/route");

    const response = await POST(makeRequest("POST", VALID_BODY));

    expect(response.status).toBe(403);
    expect(subscriptionSetMock).not.toHaveBeenCalled();
  });

  it("upserts the subscription for a verified member", async () => {
    const { POST } = await import("@/app/api/push/subscribe/route");

    const response = await POST(makeRequest("POST", VALID_BODY));

    expect(response.status).toBe(200);
    expect(subscriptionSetMock).toHaveBeenCalledTimes(1);
    const [written, options] = subscriptionSetMock.mock.calls[0]!;
    expect(written).toMatchObject({
      uid: "user_1",
      familyId: "fam_1",
      babyId: "baby_1",
      endpoint: VALID_BODY.subscription.endpoint,
      keys: VALID_BODY.subscription.keys,
    });
    expect(options).toEqual({ merge: true });
  });

  it("DELETE removes the subscription by endpoint", async () => {
    const { DELETE } = await import("@/app/api/push/subscribe/route");

    const response = await DELETE(
      makeRequest("DELETE", { endpoint: VALID_BODY.subscription.endpoint }),
    );

    expect(response.status).toBe(200);
    expect(subscriptionDeleteMock).toHaveBeenCalledTimes(1);
  });
});
