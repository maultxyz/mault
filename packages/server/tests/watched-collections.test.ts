import assert from "node:assert/strict";
import { test } from "node:test";
import type { Transaction } from "../src/db";
import { getSessionViewers } from "../src/lib/session-stream";
import { createWatchedCollections, findOpenStream, registerOpenStream } from "../src/lib/watched-collections";

const FIRST = "11111111-1111-4111-8111-111111111111";
const SECOND = "22222222-2222-4222-8222-222222222222";
const BROKEN = "33333333-3333-4333-8333-333333333333";

let openTransactions = 0;
let mostOpenTransactions = 0;
let liveGuids: string[] = [];

const run = async <T>(callback: (tx: Transaction) => Promise<T>): Promise<T> => {
  mostOpenTransactions = Math.max(mostOpenTransactions, ++openTransactions);
  try {
    return await callback({
      select: () => ({ from: () => ({ where: async () => liveGuids.map((guid) => ({ guid })) }) }),
    } as unknown as Transaction);
  } finally {
    openTransactions--;
  }
};

const isWatched = (guid: string) => getSessionViewers(guid).length > 0;

function watchedWithEvents() {
  const events: string[] = [];
  const watched = createWatchedCollections({
    orgId: "org",
    userId: "user",
    displayName: "User",
    write: (event) => {
      if (event.endsWith(":session_init")) events.push(event);
    },
    run,
    prepareSessionLoader: async () => async (_tx, guid) => {
      if (guid === BROKEN) throw new Error("statement timeout");
      return { guid };
    },
  });
  return { events, watched };
}

test("sessions load on one connection, and one that fails does not stop the others", async () => {
  mostOpenTransactions = 0;
  liveGuids = [FIRST, BROKEN, SECOND];
  const { events, watched } = watchedWithEvents();
  await watched.watch([FIRST, BROKEN, SECOND, "not-a-guid"]);
  assert.deepEqual(events, [`session:${FIRST}:session_init`, `session:${SECOND}:session_init`]);
  assert.equal(mostOpenTransactions, 1);
  watched.close();
  assert.equal([FIRST, BROKEN, SECOND].some(isWatched), false);
});

test("changing the list only loads what was added and drops what was removed", async () => {
  const { events, watched } = watchedWithEvents();
  liveGuids = [FIRST];
  await watched.watch([FIRST]);
  liveGuids = [SECOND];
  await watched.watch([FIRST, SECOND]);
  assert.deepEqual(events, [`session:${FIRST}:session_init`, `session:${SECOND}:session_init`]);
  await watched.watch([SECOND]);
  assert.deepEqual([isWatched(FIRST), isWatched(SECOND)], [false, true]);
  watched.close();
  await watched.watch([FIRST]);
  assert.equal(isWatched(FIRST), false);
});

test("an open stream is only found by the person who opened it", () => {
  const { watched } = watchedWithEvents();
  const { streamId, unregister } = registerOpenStream({ userId: "user", watched });
  assert.ok(findOpenStream(streamId, "user"));
  assert.equal(findOpenStream(streamId, "someone-else"), null);
  unregister();
  assert.equal(findOpenStream(streamId, "user"), null);
});
