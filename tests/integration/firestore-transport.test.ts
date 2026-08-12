import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { createFamily } from "@/db/repositories/family-repository";
import { createCaregiver } from "@/db/repositories/caregiver-repository";
import type { SyncQueueEntry } from "@/db/schema";

const setDocMock = vi.fn();
const docMock = vi.fn((_db: unknown, collection: string, id: string) => ({
  collection,
  id,
}));

vi.mock("firebase/firestore", () => ({
  doc: (db: unknown, collection: string, id: string) => docMock(db, collection, id),
  setDoc: (ref: unknown, data: unknown) => setDocMock(ref, data),
}));

const firestoreStub = {};
const getIdTokenMock = vi.fn().mockResolvedValue("id-token");
let currentUser: { uid: string; getIdToken: typeof getIdTokenMock } | null = {
  uid: "user_1",
  getIdToken: getIdTokenMock,
};

vi.mock("@/lib/firebase/client", () => ({
  getFirestoreOrNull: () => firestoreStub,
  getFirebaseAuthOrNull: () => ({ currentUser }),
}));

vi.mock("@/lib/firebase/config", () => ({
  isFirebaseConfigured: () => true,
}));

/**
 * M8-P1-b: `firestoreTransport` es la mitad "push" del sync real —
 * escribe cambios locales a Firestore. Se mockea el SDK completo
 * (nunca toca un proyecto real en tests) para verificar la lógica de
 * mapeo tabla→colección, el caso especial de `caregivers`, y la
 * relectura de Dexie para "delete" (la cola solo trae `{id}`, ver
 * create-repository.ts).
 */
describe("firestoreTransport", () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));

  beforeEach(async () => {
    vi.clearAllMocks();
    currentUser = { uid: "user_1", getIdToken: getIdTokenMock };
    getIdTokenMock.mockResolvedValue("id-token");
    fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await Promise.all(getDb().tables.map((t) => t.clear()));
  });

  it("writes a create entry to the collection matching entityTable, keyed by entityId", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const family = await createFamily("Familia Test", "user_1");

    const entry: SyncQueueEntry = {
      id: "q1",
      entityTable: "families",
      entityId: family.id,
      operation: "create",
      payload: family,
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    const result = await firestoreTransport.push(entry);

    expect(result).toEqual({ ok: true });
    expect(docMock).toHaveBeenCalledWith(firestoreStub, "families", family.id);
    expect(setDocMock).toHaveBeenCalledTimes(1);
    const written = setDocMock.mock.calls[0]![1] as { name: string };
    expect(written.name).toBe("Familia Test");
  });

  it("uses the deterministic {familyId}_{userId} doc id for caregivers, not the local ULID", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const family = await createFamily("Familia Test", "user_1");
    const caregiver = await createCaregiver(
      {
        familyId: family.id,
        userId: "user_1",
        role: "owner",
        permissions: {
          routine: true,
          growth: true,
          health: true,
          documents: true,
          treatments: true,
          settings: true,
        },
      },
      "user_1",
    );

    const entry: SyncQueueEntry = {
      id: "q2",
      entityTable: "caregivers",
      entityId: caregiver.id, // ULID local — NO debe ser el doc id real
      operation: "create",
      payload: caregiver,
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    const result = await firestoreTransport.push(entry);

    expect(result).toEqual({ ok: true });
    expect(docMock).toHaveBeenCalledWith(
      firestoreStub,
      "caregivers",
      `${family.id}_user_1`,
    );
  });

  it("re-reads the full tombstoned record from Dexie for a delete entry (queue payload is only {id})", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const family = await createFamily("Familia Test", "user_1");
    await getDb().families.update(family.id, { deletedAt: new Date().toISOString() });

    const entry: SyncQueueEntry = {
      id: "q3",
      entityTable: "families",
      entityId: family.id,
      operation: "delete",
      payload: { id: family.id }, // como enqueue() lo arma de verdad
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    const result = await firestoreTransport.push(entry);

    expect(result).toEqual({ ok: true });
    const written = setDocMock.mock.calls[0]![1] as { deletedAt?: string };
    expect(written.deletedAt).toBeDefined();
  });

  it("falls back to the queue payload when the local record no longer exists", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const entry: SyncQueueEntry = {
      id: "q4",
      entityTable: "families",
      entityId: "already_purged",
      operation: "delete",
      payload: { id: "already_purged", name: "leftover" },
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    const result = await firestoreTransport.push(entry);

    expect(result).toEqual({ ok: true });
    const written = setDocMock.mock.calls[0]![1] as { id: string };
    expect(written.id).toBe("already_purged");
  });

  it("reports no_backend_configured (retryable) when there is no signed-in Firebase user", async () => {
    currentUser = null;
    const { firestoreTransport } = await import("@/sync/transport");
    const family = await createFamily("Familia Test", "user_1");

    const result = await firestoreTransport.push({
      id: "q5",
      entityTable: "families",
      entityId: family.id,
      operation: "create",
      payload: family,
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    });

    expect(result).toEqual({
      ok: false,
      retryable: true,
      error: "no_backend_configured",
    });
    expect(setDocMock).not.toHaveBeenCalled();
  });

  it("classifies permission-denied as non-retryable and network errors as retryable", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const family = await createFamily("Familia Test", "user_1");
    const entry: SyncQueueEntry = {
      id: "q6",
      entityTable: "families",
      entityId: family.id,
      operation: "create",
      payload: family,
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    setDocMock.mockRejectedValueOnce(
      Object.assign(new Error("Missing permissions"), { code: "permission-denied" }),
    );
    const denied = await firestoreTransport.push(entry);
    expect(denied.ok).toBe(false);
    if (!denied.ok) expect(denied.retryable).toBe(false);

    setDocMock.mockRejectedValueOnce(
      Object.assign(new Error("Service unavailable"), { code: "unavailable" }),
    );
    const unavailable = await firestoreTransport.push(entry);
    expect(unavailable.ok).toBe(false);
    if (!unavailable.ok) expect(unavailable.retryable).toBe(true);
  });

  // Bug real encontrado en verificación en vivo (M8-P1-b): setDoc()
  // rechaza CUALQUIER campo `undefined` de forma síncrona, algo
  // perfectamente válido en el resto del dominio (campos opcionales
  // sin usar). Rompía cada sync real hasta corregirlo.
  it("strips undefined fields (including nested) before calling setDoc, since Firestore rejects them", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const family = await createFamily("Familia Test", "user_1");
    await getDb().families.update(family.id, {
      // Simula un campo opcional presente-pero-vacío, como pasaría de
      // verdad con un TreatmentRecord.dueDate o CaregiverRecord.displayName.
      // @ts-expect-error -- forzamos un campo extra con undefined a propósito
      extra: undefined,
    });

    const entry: SyncQueueEntry = {
      id: "q7",
      entityTable: "families",
      entityId: family.id,
      operation: "create",
      payload: family,
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    const result = await firestoreTransport.push(entry);

    expect(result).toEqual({ ok: true });
    const written = setDocMock.mock.calls[0]![1] as Record<string, unknown>;
    expect("extra" in written).toBe(false);
    expect(written.name).toBe("Familia Test");
  });

  // Bug real encontrado en vivo: auditEvents no tiene `allow create`
  // en las reglas (de solo lectura del lado del cliente, a propósito
  // — integridad del log) — sin este corte, cada intento fallaba para
  // siempre con "Missing or insufficient permissions".
  it("never attempts to sync auditEvents — client-read-only by design", async () => {
    const { firestoreTransport } = await import("@/sync/transport");
    const entry: SyncQueueEntry = {
      id: "q8",
      entityTable: "auditEvents",
      entityId: "audit_1",
      operation: "create",
      payload: { id: "audit_1", action: "algo" },
      enqueuedAt: new Date().toISOString(),
      attempts: 0,
      status: "pending",
    };

    const result = await firestoreTransport.push(entry);

    expect(result).toEqual({
      ok: false,
      retryable: false,
      error: "client_read_only_by_design",
    });
    expect(setDocMock).not.toHaveBeenCalled();
  });

  // M7-P1-a (ADR-015): un ReminderRecord sincronizado dispara un
  // aviso best-effort a los demás cuidadores vía /api/push/notify.
  describe("push remoto real (M7-P1-a)", () => {
    async function makeReminderEntry(
      operation: SyncQueueEntry["operation"] = "create",
    ): Promise<SyncQueueEntry> {
      const { createReminder } = await import("@/db/repositories/reminder-repository");
      const family = await createFamily("Familia Test", "user_1");
      const reminder = await createReminder(
        {
          familyId: family.id,
          babyId: "baby_1",
          type: "vaccine",
          title: "Vacuna DPT",
          dueAt: new Date().toISOString(),
          priority: "normal",
        },
        "user_1",
      );
      return {
        id: "q9",
        entityTable: "reminders",
        entityId: reminder.id,
        operation,
        payload: reminder,
        enqueuedAt: new Date().toISOString(),
        attempts: 0,
        status: "pending",
      };
    }

    it("notifies the family after a successful create", async () => {
      const { firestoreTransport } = await import("@/sync/transport");
      const entry = await makeReminderEntry("create");

      const result = await firestoreTransport.push(entry);

      expect(result).toEqual({ ok: true });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const [url, init] = fetchMock.mock.calls[0]!;
      expect(url).toBe("/api/push/notify");
      expect((init as RequestInit).headers).toMatchObject({
        Authorization: "Bearer id-token",
      });
      const body = JSON.parse((init as RequestInit).body as string) as { title: string };
      expect(body.title).toBe("SAMMY — Nuevo recordatorio");
    });

    it("does not notify for a delete operation", async () => {
      const { firestoreTransport } = await import("@/sync/transport");
      const entry = await makeReminderEntry("delete");

      await firestoreTransport.push(entry);

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("does not notify for tables other than reminders", async () => {
      const { firestoreTransport } = await import("@/sync/transport");
      const family = await createFamily("Familia Test", "user_1");

      await firestoreTransport.push({
        id: "q10",
        entityTable: "families",
        entityId: family.id,
        operation: "create",
        payload: family,
        enqueuedAt: new Date().toISOString(),
        attempts: 0,
        status: "pending",
      });

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("a failed notify call never fails the push() result — best-effort only", async () => {
      fetchMock.mockRejectedValueOnce(new Error("network down"));
      const { firestoreTransport } = await import("@/sync/transport");
      const entry = await makeReminderEntry("create");

      const result = await firestoreTransport.push(entry);

      expect(result).toEqual({ ok: true });
    });
  });
});
