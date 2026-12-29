import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import {
  MACHINE_STATUS_PROGRESS_INTERVAL_MS,
  SORTERS_CHANGED_EVENT,
  machineProgressWaitMs,
  type MachineStatusInput,
} from "@magic-vault/shared";
import { SORTERS_CHANGED_THROTTLE_MS } from "../src/lib/constants/timing";
import { acquireDeviceLease, releaseDeviceLease } from "../src/lib/device-leases";
import { subscribeOrgEvents } from "../src/lib/session-stream";

const STATUS = {
  runState: "running",
  attention: null,
  sessionScanCount: 3,
  binFill: null,
  lastCard: null,
} as unknown as MachineStatusInput;

test("card counts wait for the interval, everything else is sent at once", () => {
  const published = { status: STATUS, publishedAt: 1_000 };
  const nextCard = { ...STATUS, sessionScanCount: 4 };
  assert.equal(machineProgressWaitMs(null, nextCard, 1_100), 0);
  assert.equal(machineProgressWaitMs(published, nextCard, 1_100), MACHINE_STATUS_PROGRESS_INTERVAL_MS - 100);
  assert.equal(machineProgressWaitMs(published, nextCard, 1_000 + MACHINE_STATUS_PROGRESS_INTERVAL_MS), 0);
  assert.equal(machineProgressWaitMs(published, { ...nextCard, runState: "paused" }, 1_100), 0);
});

test("sorters connecting and disconnecting together announce one change to their organization", async () => {
  const events: string[] = [];
  const otherOrgEvents: string[] = [];
  const unsubscribe = subscribeOrgEvents("sorters-org", (event) => void events.push(event));
  const unsubscribeOther = subscribeOrgEvents("sorters-other-org", (event) => void otherOrgEvents.push(event));
  acquireDeviceLease("sorters-org", "a", null);
  acquireDeviceLease("sorters-org", "b", null);
  acquireDeviceLease("sorters-org", "a", null);
  releaseDeviceLease("sorters-org", "b");
  await sleep(SORTERS_CHANGED_THROTTLE_MS + 100);
  assert.deepEqual(events, [SORTERS_CHANGED_EVENT]);
  acquireDeviceLease("sorters-org", "a", null);
  await sleep(SORTERS_CHANGED_THROTTLE_MS + 100);
  assert.equal(events.length, 1);
  assert.deepEqual(otherOrgEvents, []);
  releaseDeviceLease("sorters-org", "a");
  unsubscribe();
  unsubscribeOther();
});
