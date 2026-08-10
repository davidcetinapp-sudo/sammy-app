import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { enqueue, listPending, countPending } from "@/sync/queue-repository";
import { processSyncQueue } from "@/sync/process-queue";
import * as transportModule from "@/sync/transport";
import type { SyncPushResult } from "@/sync/transport";

describe("sync queue", () => {
  beforeEach(async () => {
    await getDb().syncQueue.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("enqueues an operation and lists it as pending", async () => {
    const entry = await enqueue("families", "fam_x", "create", { name: "Test" });

    const pending = await listPending();
    expect(pending.map((e) => e.id)).toContain(entry.id);
    expect(await countPending()).toBe(1);
  });

  it("does nothing when no backend is configured (isSyncAvailable = false)", async () => {
    await enqueue("families", "fam_x", "create", { name: "Test" });

    const result = await processSyncQueue();

    expect(result).toEqual({ attempted: 0, synced: 0, deferred: 0, failed: 0 });
    expect(await countPending()).toBe(1); // sigue en la cola, no se perdió nada
  });

  it("syncs and removes an entry when the transport succeeds", async () => {
    vi.spyOn(transportModule, "isSyncAvailable").mockReturnValue(true);
    vi.spyOn(transportModule, "getActiveTransport").mockReturnValue({
      push: async (): Promise<SyncPushResult> => ({ ok: true }),
    });

    await enqueue("families", "fam_x", "create", { name: "Test" });
    const result = await processSyncQueue();

    expect(result).toEqual({ attempted: 1, synced: 1, deferred: 0, failed: 0 });
    expect(await countPending()).toBe(0);
  });

  it("keeps a retryable failure in the queue and respects backoff on immediate retry", async () => {
    vi.spyOn(transportModule, "isSyncAvailable").mockReturnValue(true);
    vi.spyOn(transportModule, "getActiveTransport").mockReturnValue({
      push: async (): Promise<SyncPushResult> => ({
        ok: false,
        retryable: true,
        error: "network_error",
      }),
    });

    await enqueue("families", "fam_x", "create", { name: "Test" });

    const now = new Date("2026-08-10T10:00:00Z");
    const first = await processSyncQueue(now);
    expect(first).toEqual({ attempted: 1, synced: 0, deferred: 1, failed: 0 });
    expect(await countPending()).toBe(1);

    // Mismo instante: todavía dentro de la ventana de backoff, no reintenta.
    const second = await processSyncQueue(now);
    expect(second).toEqual({ attempted: 0, synced: 0, deferred: 1, failed: 0 });
    expect(await countPending()).toBe(1);
  });

  it("marks a non-retryable failure as failed without endless retries", async () => {
    vi.spyOn(transportModule, "isSyncAvailable").mockReturnValue(true);
    vi.spyOn(transportModule, "getActiveTransport").mockReturnValue({
      push: async (): Promise<SyncPushResult> => ({
        ok: false,
        retryable: false,
        error: "invalid_payload",
      }),
    });

    await enqueue("families", "fam_x", "create", { name: "Test" });
    const result = await processSyncQueue();

    expect(result).toEqual({ attempted: 1, synced: 0, deferred: 0, failed: 1 });
    const [entry] = await listPending();
    expect(entry?.lastError).toBe("invalid_payload");
  });
});
