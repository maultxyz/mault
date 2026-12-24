import assert from "node:assert/strict";
import { test } from "node:test";
import {
  machinesOverview,
  namesMatching,
  type MachinesPageEntry,
  type MachineStatus,
  type PiHostSummary,
  type PiScanSessionState,
} from "@magic-vault/shared";

const machineEntry = (id: string, machine: Partial<MachineStatus>): MachinesPageEntry => ({
  id,
  name: id,
  machine: { machineId: id, name: id, deviceGuid: `device-${id}`, runState: "idle", ...machine } as MachineStatus,
  host: null,
});
const piEntry = (id: string, connected: boolean, scanState: Partial<PiScanSessionState> | null): MachinesPageEntry => ({
  id,
  name: id,
  machine: null,
  host: { guid: id, name: id, sorterDeviceGuid: `device-${id}`, connected, scanState, update: null } as PiHostSummary,
});
const device = (guid: string) => ({ guid, name: guid });
const ids = (entries: MachinesPageEntry[]) => entries.map((entry) => entry.id);

test("sorters are counted once, whether they are shown as a machine, a Pi or a saved device", () => {
  const overview = machinesOverview({
    entries: [
      machineEntry("running", { runState: "running", canPause: true }),
      piEntry("pi", true, { phase: "running" }),
      piEntry("pi-off", false, null),
    ],
    devices: ["device-running", "device-pi", "device-pi-off", "phone", "shelf"].map(device),
    otherConnectedDeviceGuids: new Set(["phone", "device-pi"]),
  });
  assert.equal(overview.totalCount, 5);
  assert.equal(overview.connectedCount, 3);
  assert.equal(overview.sortingCount, 2);
  assert.equal(overview.offlineCount, 2);
  assert.deepEqual(overview.otherConnectedDevices, [device("phone")]);
  assert.deepEqual(overview.offlineDevices, [device("shelf")]);
  assert.deepEqual(ids(overview.pausableEntries), ["running", "pi"]);
});

test("resuming every sorter skips the ones that need someone and Pis holding a card for a decision", () => {
  const overview = machinesOverview({
    entries: [
      machineEntry("paused", { runState: "paused", canResume: true }),
      machineEntry("jammed", { runState: "attention", canResume: true }),
      piEntry("pi-paused", true, { phase: "paused" }),
      piEntry("pi-holding", true, { phase: "paused", secondAttemptHold: {} as PiScanSessionState["secondAttemptHold"] }),
      piEntry("pi-stopped", true, { phase: "paused", emergencyStopped: true }),
    ],
    devices: [],
    otherConnectedDeviceGuids: new Set(),
  });
  assert.deepEqual(ids(overview.resumableEntries), ["paused", "pi-paused"]);
  assert.equal(overview.attentionCount, 2);
});

test("names are searched without case or outer spaces", () => {
  assert.deepEqual(namesMatching([device("Garage"), device("Office")], " gar "), [device("Garage")]);
  assert.equal(namesMatching([device("Garage"), device("Office")], " ").length, 2);
});
