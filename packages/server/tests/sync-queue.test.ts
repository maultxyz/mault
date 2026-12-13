import assert from "node:assert/strict";
import childProcess, { type ChildProcess } from "node:child_process";
import { EventEmitter } from "node:events";
import { test } from "node:test";
import { SYNC_QUEUE_MAX_ENTRIES } from "@magic-vault/shared";
import {
  getStatus,
  queueSync,
  removeQueuedSync,
  startSync,
} from "../src/lib/sync-job";

function mockWorkers(t: { mock: { method: typeof test.mock.method } }) {
  const workers: (EventEmitter & { startedGameKey?: string })[] = [];
  t.mock.method(childProcess, "fork", () => {
    const worker = Object.assign(new EventEmitter(), {
      send: (message: { type: string; gameKey?: string }) => {
        if (message.type === "start") worker.startedGameKey = message.gameKey;
        return true;
      },
      startedGameKey: undefined as string | undefined,
    });
    workers.push(worker);
    return worker as unknown as ChildProcess;
  });
  return workers;
}

function finishWorker(worker: EventEmitter): void {
  worker.emit("message", { type: "patchState", patch: { status: "completed" } });
  worker.emit("close", 0, null);
}

test("queued syncs start in order once the running sync ends", (t) => {
  const workers = mockWorkers(t);
  startSync(undefined, "mtg", "en", false);
  assert.ok(queueSync(undefined, { gameKey: "pokemon", lang: "en", forceResync: false, vectorizeOn: "server" }));
  assert.ok(queueSync(undefined, { gameKey: "lorcana", lang: "en", forceResync: true, concurrency: 8, vectorizeOn: "server" }));
  assert.deepEqual(getStatus().queue?.map((entry) => entry.gameKey), ["pokemon", "lorcana"]);

  finishWorker(workers[0]);
  assert.equal(workers[1].startedGameKey, "pokemon");
  assert.equal(getStatus().gameKey, "pokemon");
  assert.equal(getStatus().status, "running");
  assert.deepEqual(getStatus().queue?.map((entry) => entry.gameKey), ["lorcana"]);

  workers[1].emit("close", 1, null);
  assert.equal(workers[2].startedGameKey, "lorcana");
  assert.equal(getStatus().concurrency, 8);
  assert.equal(getStatus().queue, undefined);
  finishWorker(workers[2]);
  assert.equal(workers.length, 3);
});

test("the queue refuses entries past its limit and drops removed ones", (t) => {
  const workers = mockWorkers(t);
  startSync(undefined, "mtg", "en", false);
  for (let index = 0; index < SYNC_QUEUE_MAX_ENTRIES; index++) {
    assert.ok(queueSync(undefined, { gameKey: "pokemon", lang: "en", forceResync: false, vectorizeOn: "server" }));
  }
  assert.equal(queueSync(undefined, { gameKey: "pokemon", lang: "en", forceResync: false, vectorizeOn: "server" }), false);

  for (const entry of getStatus().queue ?? []) removeQueuedSync(entry.id);
  assert.equal(getStatus().queue, undefined);
  finishWorker(workers[0]);
  assert.equal(workers.length, 1);
});
