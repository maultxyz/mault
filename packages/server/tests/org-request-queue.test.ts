import assert from "node:assert/strict";
import test from "node:test";
import { createOrgRequestQueue } from "../src/lib/org-request-queue";

test("org request queue runs one task per org at a time and refuses past its waiting limit", async () => {
  const queue = createOrgRequestQueue({ maxWaitingRequestsPerOrg: 1 });
  const order: string[] = [];
  let releaseFirst: () => void = () => undefined;
  const first = queue.tryRun("org-a", async () => {
    order.push("first started");
    await new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });
    order.push("first finished");
    return 1;
  });
  const second = queue.tryRun("org-a", async () => {
    order.push("second started");
    return 2;
  });
  const refused = queue.tryRun("org-a", async () => 3);
  const otherOrg = queue.tryRun("org-b", async () => 4);
  assert.ok(first);
  assert.ok(second);
  assert.equal(refused, null);
  assert.equal(await otherOrg, 4);
  releaseFirst();
  assert.deepEqual([await first, await second], [1, 2]);
  assert.deepEqual(order, ["first started", "first finished", "second started"]);
  assert.ok(queue.tryRun("org-a", async () => 5));
});

test("org request queue keeps going after a failed task", async () => {
  const queue = createOrgRequestQueue({ maxWaitingRequestsPerOrg: 1 });
  const failed = queue.tryRun("org-a", async () => {
    throw new Error("load failed");
  });
  const next = queue.tryRun("org-a", async () => "next");
  await assert.rejects(failed!, /load failed/);
  assert.equal(await next, "next");
});
