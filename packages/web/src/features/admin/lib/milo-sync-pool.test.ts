import { MILO_MODEL } from "@magic-vault/shared";
import { MiloSyncPool } from "@/features/admin/lib/milo-sync-pool";
import { BROWSER_EMBED_WORKER_MAX } from "@/lib/constants/admin";
import { afterEach, describe, expect, it, vi } from "vitest";

const openPools: MiloSyncPool[] = [];

function trackPool(pool: MiloSyncPool) {
  openPools.push(pool);
  return pool;
}

function fakeWorkers(mode: "normal" | "hold" | "fail") {
  const instances: FakeWorker[] = [];
  class FakeWorker {
    onmessage: ((event: MessageEvent) => void) | null = null;
    onerror: (() => void) | null = null;
    terminated = false;
    constructor() {
      instances.push(this);
    }
    postMessage(message: { type: string; id?: number }) {
      if (message.type === "embed" && mode === "hold") return;
      queueMicrotask(() => {
        if (this.terminated) return;
        this.onmessage?.({
          data:
            message.type === "init"
              ? { type: "ready" }
              : mode === "fail"
                ? { type: "error", id: message.id, message: "RuntimeError: out of memory" }
                : { type: "embedding", id: message.id, embedding: [1] },
        } as MessageEvent);
      });
    }
    terminate() {
      this.terminated = true;
    }
  }
  vi.stubGlobal("Worker", FakeWorker);
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () => new Response(new Uint8Array([1])),
  );
  vi.spyOn(globalThis.crypto.subtle, "digest").mockImplementation(
    async () => Uint8Array.from(Buffer.from(MILO_MODEL.sha256, "hex")).buffer,
  );
  return instances;
}

const canvas = {
  getContext: () => ({ getImageData: () => ({ data: new Uint8ClampedArray(4) }) }),
} as unknown as HTMLCanvasElement;

afterEach(() => {
  for (const pool of openPools.splice(0)) pool.close();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("MiloSyncPool", () => {
  it("shares a bounded number of model runtimes across 32 cards", async () => {
    const instances = fakeWorkers("normal");
    const pool = trackPool(await MiloSyncPool.create(32));
    expect(instances).toHaveLength(BROWSER_EMBED_WORKER_MAX);
    const results = await Promise.all(Array.from({ length: 32 }, () => pool.embed(canvas)));
    expect(results).toHaveLength(32);
    expect(results.every((embedding) => embedding[0] === 1)).toBe(true);
  });

  it("rejects active and waiting work on cancel without poisoning a later pool", async () => {
    const instances = fakeWorkers("hold");
    const controller = new AbortController();
    const pool = trackPool(await MiloSyncPool.create(32, controller.signal));
    const completion = Promise.allSettled(
      Array.from({ length: 32 }, () => pool.embed(canvas)),
    );
    await Promise.resolve();
    controller.abort();
    expect((await completion).every((result) => result.status === "rejected")).toBe(true);
    expect(instances.every((worker) => worker.terminated)).toBe(true);
    trackPool(await MiloSyncPool.create(1));
  });

  it("stops all work after a fatal inference error and refuses to retry before a reload", async () => {
    const instances = fakeWorkers("fail");
    const pool = trackPool(await MiloSyncPool.create(32));
    const results = await Promise.allSettled(
      Array.from({ length: 32 }, () => pool.embed(canvas)),
    );
    expect(results.every((result) => result.status === "rejected")).toBe(true);
    expect(pool.failure?.message).toMatch(/out of memory/);
    expect(instances.every((worker) => worker.terminated)).toBe(true);
    const workerCount = instances.length;
    await expect(MiloSyncPool.create(32)).rejects.toThrow(/out of memory/);
    expect(instances).toHaveLength(workerCount);
  });
});
