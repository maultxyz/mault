import assert from "node:assert/strict";
import { test } from "node:test";
import { setImmediate as nextTurn } from "node:timers/promises";
import { createDueWorkPump } from "../src/lib/webhooks/due-work-pump";

test("work added while the pump finds nothing due is still picked up", async () => {
  const queue: string[] = [];
  const done: string[] = [];
  let addWorkDuringNextCheck = true;
  const pump = createDueWorkPump<string>({
    name: "test",
    concurrency: 2,
    claimDue: async (limit) => queue.splice(0, limit),
    run: async (item) => void done.push(item),
    msUntilNextDue: async () => {
      if (addWorkDuringNextCheck) {
        addWorkDuringNextCheck = false;
        queue.push("late");
        pump.wake();
      }
      return null;
    },
  });
  pump.wake();
  for (let turn = 0; turn < 5; turn++) await nextTurn();
  assert.deepEqual(done, ["late"]);
});

test("never runs more than its concurrency, and one failure doesn't stop the rest", async (t) => {
  t.mock.method(console, "error", () => undefined);
  const queue = ["a", "fails", "b", "c", "d"];
  const done: string[] = [];
  let running = 0;
  let mostRunning = 0;
  const pump = createDueWorkPump<string>({
    name: "test",
    concurrency: 2,
    claimDue: async (limit) => queue.splice(0, limit),
    run: async (item) => {
      mostRunning = Math.max(mostRunning, ++running);
      await nextTurn();
      running--;
      if (item === "fails") throw new Error("failed");
      done.push(item);
    },
    msUntilNextDue: async () => null,
  });
  pump.wake();
  for (let turn = 0; turn < 20; turn++) await nextTurn();
  assert.deepEqual(done.sort(), ["a", "b", "c", "d"]);
  assert.equal(mostRunning, 2);
});
