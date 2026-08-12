import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { createFamily } from "@/db/repositories/family-repository";
import { enqueue } from "@/sync/queue-repository";

interface FakeRef {
  __kind: "doc" | "collection" | "query" | "where";
  table?: string;
  id?: string;
  ref?: FakeRef;
}

interface Listener {
  ref: FakeRef;
  onNext: (snapshot: unknown) => void;
  onError: (error: unknown) => void;
  unsubscribe: ReturnType<typeof vi.fn>;
}

let listeners: Listener[] = [];
const getDocMock = vi.fn();

vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, table: string, id: string): FakeRef => ({
    __kind: "doc",
    table,
    id,
  }),
  collection: (_db: unknown, table: string): FakeRef => ({
    __kind: "collection",
    table,
  }),
  where: (field: string, op: string, value: unknown): FakeRef => ({
    __kind: "where",
    table: `${field}${op}${String(value)}`,
  }),
  query: (ref: FakeRef): FakeRef => ({
    __kind: "query",
    ref,
  }),
  onSnapshot: (
    ref: FakeRef,
    onNext: (snapshot: unknown) => void,
    onError: (error: unknown) => void,
  ) => {
    const unsubscribe = vi.fn();
    listeners.push({ ref, onNext, onError, unsubscribe });
    return unsubscribe;
  },
  getDoc: (ref: FakeRef) => getDocMock(ref),
}));

const firestoreStub = {};
vi.mock("@/lib/firebase/client", () => ({
  getFirestoreOrNull: () => firestoreStub,
  getFirebaseAuthOrNull: () => ({ currentUser: { uid: "user_1" } }),
}));

function tableOf(ref: FakeRef): string | undefined {
  if (ref.__kind === "doc" || ref.__kind === "collection") return ref.table;
  if (ref.__kind === "query" && ref.ref) return tableOf(ref.ref);
  return undefined;
}

function findFamilyDocListener(): Listener {
  const found = listeners.find(
    (l) => l.ref.__kind === "doc" && l.ref.table === "families",
  );
  if (!found) throw new Error("no families doc listener registered");
  return found;
}

function findCollectionListener(table: string): Listener {
  const found = listeners.find(
    (l) => l.ref.__kind === "query" && tableOf(l.ref) === table,
  );
  if (!found) throw new Error(`no collection listener registered for ${table}`);
  return found;
}

function fakeDocSnapshot(exists: boolean, data?: Record<string, unknown>) {
  return { exists: () => exists, data: () => data };
}

function fakeQuerySnapshot(
  changes: {
    type: "added" | "modified" | "removed";
    id: string;
    data?: Record<string, unknown>;
  }[],
) {
  return {
    docChanges: () =>
      changes.map((c) => ({ type: c.type, doc: { id: c.id, data: () => c.data } })),
  };
}

/**
 * Deja correr las promesas encoladas por un callback `onNext` no
 * esperado y, sobre todo, las transacciones de `fake-indexeddb`, que
 * resuelven en un macrotask — encadenar `Promise.resolve()` no
 * alcanza.
 */
async function flush(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 20));
}

/**
 * M8-P1-b: la mitad "pull" del sync real (Firestore→Dexie). Se mockea
 * el SDK completo — el objetivo es probar la lógica de merge
 * (last-write-wins por `version`, protección de ediciones locales sin
 * sincronizar) contra un Dexie real (`fake-indexeddb`), no contra un
 * proyecto de verdad.
 */
describe("pull-sync", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    listeners = [];
    await Promise.all(getDb().tables.map((t) => t.clear()));
  });

  it("applies a remote snapshot that is newer than the local version", async () => {
    const { startPullSync } = await import("@/sync/pull-sync");
    const family = await createFamily("Nombre viejo", "user_1");
    // `createFamily` ya encoló un "create" en syncQueue — simula que
    // ese push ya se completó (si no, el snapshot remoto se diferiría
    // por tener un cambio local "pendiente", que es justo lo que
    // prueba el siguiente test).
    await getDb().syncQueue.clear();

    const handle = startPullSync();
    await flush();

    const listener = findFamilyDocListener();
    listener.onNext(
      fakeDocSnapshot(true, {
        ...family,
        name: "Nombre nuevo",
        version: family.version + 1,
      }),
    );
    await flush();

    const updated = await getDb().families.get(family.id);
    expect(updated?.name).toBe("Nombre nuevo");
    expect(updated?.syncStatus).toBe("synced");

    handle.stop();
  });

  it("ignores a remote snapshot that is not newer than the local version", async () => {
    const { startPullSync } = await import("@/sync/pull-sync");
    const family = await createFamily("Nombre local", "user_1");
    // Simula que ya tiene una edición local más nueva (version 5) y
    // que ese cambio ya se sincronizó (queue vacía).
    await getDb().families.update(family.id, { version: 5 });
    await getDb().syncQueue.clear();

    const handle = startPullSync();
    await flush();

    const listener = findFamilyDocListener();
    listener.onNext(
      fakeDocSnapshot(true, { ...family, name: "Nombre remoto viejo", version: 2 }),
    );
    await flush();

    const stillLocal = await getDb().families.get(family.id);
    expect(stillLocal?.name).toBe("Nombre local");
    expect(stillLocal?.version).toBe(5);

    handle.stop();
  });

  it("defers a remote snapshot while there is an unsynced local change, then applies it once that change clears", async () => {
    const { startPullSync, reconcileDeferredPulls } = await import("@/sync/pull-sync");
    const family = await createFamily("Nombre local", "user_1");
    // Un cambio local sin sincronizar todavía para este mismo registro.
    await enqueue("families", family.id, "update", family);

    const handle = startPullSync();
    await flush();

    const listener = findFamilyDocListener();
    listener.onNext(
      fakeDocSnapshot(true, {
        ...family,
        name: "Nombre remoto",
        version: family.version + 1,
      }),
    );
    await flush();

    // Todavía no se aplica — hay un cambio local pendiente para el mismo id.
    expect((await getDb().families.get(family.id))?.name).toBe("Nombre local");

    // El cambio local termina de sincronizar (la cola se vacía)...
    await getDb().syncQueue.clear();
    // ...y el siguiente barrido de reconciliación aplica lo diferido.
    await reconcileDeferredPulls();

    expect((await getDb().families.get(family.id))?.name).toBe("Nombre remoto");

    handle.stop();
  });

  it("flags a real conflict when local and remote independently produced the same version with different content", async () => {
    const { startPullSync, reconcileDeferredPulls } = await import("@/sync/pull-sync");
    const { updateFamily } = await import("@/db/repositories/family-repository");
    const family = await createFamily("Nombre base", "user_1");
    await getDb().syncQueue.clear(); // el create ya se sincronizó

    const handle = startPullSync();
    await flush();

    // Edición local: version 1 → 2, todavía sin sincronizar.
    const localUpdated = await updateFamily(family.id, { name: "Nombre local" });
    expect(localUpdated.version).toBe(2);

    // El otro dispositivo llegó a la MISMA version 2 desde la misma
    // base (version 1), con contenido distinto — llega mientras el
    // cambio local sigue pendiente, así que se difiere.
    const listener = findFamilyDocListener();
    listener.onNext(
      fakeDocSnapshot(true, { ...family, name: "Nombre remoto", version: 2 }),
    );
    await flush();

    // El cambio local termina de sincronizar...
    await getDb().syncQueue.clear();
    // ...y al reconciliar, el empate de version con contenido distinto
    // se detecta como conflicto real — no se pisa nada en silencio.
    await reconcileDeferredPulls();

    const stillLocal = await getDb().families.get(family.id);
    expect(stillLocal?.name).toBe("Nombre local");
    expect(stillLocal?.syncStatus).toBe("conflict");

    const conflicts = await getDb().syncConflicts.toArray();
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]).toMatchObject({
      entityTable: "families",
      entityId: family.id,
      version: 2,
    });
    expect(conflicts[0]?.localSnapshot.name).toBe("Nombre local");
    expect(conflicts[0]?.remoteSnapshot.name).toBe("Nombre remoto");

    handle.stop();
  });

  it("does not flag a conflict when the tied version has identical content (e.g. a retried delivery)", async () => {
    const { startPullSync, reconcileDeferredPulls } = await import("@/sync/pull-sync");
    const { updateFamily } = await import("@/db/repositories/family-repository");
    const family = await createFamily("Nombre base", "user_1");
    await getDb().syncQueue.clear();

    const handle = startPullSync();
    await flush();

    const localUpdated = await updateFamily(family.id, { name: "Nombre local" });

    const listener = findFamilyDocListener();
    listener.onNext(fakeDocSnapshot(true, { ...localUpdated }));
    await flush();

    await getDb().syncQueue.clear();
    await reconcileDeferredPulls();

    expect(await getDb().syncConflicts.toArray()).toHaveLength(0);
    expect((await getDb().families.get(family.id))?.name).toBe("Nombre local");

    handle.stop();
  });

  it("ignores 'removed' doc changes on family-scoped collections (domain never hard-deletes)", async () => {
    const { startPullSync } = await import("@/sync/pull-sync");
    await createFamily("Familia", "user_1");

    const handle = startPullSync();
    await flush();

    const listener = findCollectionListener("babies");
    listener.onNext(
      fakeQuerySnapshot([
        { type: "removed", id: "baby_ghost", data: { id: "baby_ghost" } },
      ]),
    );
    await flush();

    expect(await getDb().babies.get("baby_ghost")).toBeUndefined();

    handle.stop();
  });

  it("applies an 'added' doc change on a family-scoped collection", async () => {
    const { startPullSync } = await import("@/sync/pull-sync");
    const family = await createFamily("Familia", "user_1");

    const handle = startPullSync();
    await flush();

    const listener = findCollectionListener("babies");
    const babyData = {
      id: "baby_1",
      familyId: family.id,
      name: "Samuel",
      stage: "infant",
      timezone: "America/Bogota",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: "user_1",
      deviceId: "device_remote",
      syncStatus: "pending",
      version: 1,
    };
    listener.onNext(fakeQuerySnapshot([{ type: "added", id: "baby_1", data: babyData }]));
    await flush();

    const baby = await getDb().babies.get("baby_1");
    expect(baby?.name).toBe("Samuel");
    expect(baby?.syncStatus).toBe("synced");

    handle.stop();
  });

  it("pullRecordOnce caches a single document without a subscription", async () => {
    const { pullRecordOnce } = await import("@/sync/pull-sync");
    getDocMock.mockResolvedValueOnce(
      fakeDocSnapshot(true, {
        id: "inv_1",
        familyId: "fam_1",
        familyName: "Familia Demo",
        role: "viewer",
        permissions: {
          routine: true,
          growth: false,
          health: false,
          documents: false,
          treatments: false,
          settings: false,
        },
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: "owner_uid",
        deviceId: "device_remote",
        syncStatus: "pending",
      }),
    );

    const found = await pullRecordOnce("invitations", "inv_1");

    expect(found).toBe(true);
    const invitation = await getDb().invitations.get("inv_1");
    expect(invitation?.familyName).toBe("Familia Demo");
  });

  it("pullRecordOnce returns false when the document does not exist", async () => {
    const { pullRecordOnce } = await import("@/sync/pull-sync");
    getDocMock.mockResolvedValueOnce(fakeDocSnapshot(false));

    const found = await pullRecordOnce("invitations", "inv_missing");

    expect(found).toBe(false);
    expect(await getDb().invitations.get("inv_missing")).toBeUndefined();
  });
});
