import assert from "node:assert/strict";
import { test } from "node:test";
import {
  linkedPiHostGuidOfMachine,
  linkedPiMachineId,
  piScanCardsPerMinute,
  piScanRunElapsedMs,
  raspberryPiHubStatus,
  raspberryPiRunFormSchema,
  type PiHostSummary,
  type PiScanSessionState,
} from "@magic-vault/shared";

const STARTED_AT = "2026-12-11T10:00:00.000Z";
const startedAtMs = Date.parse(STARTED_AT);

function scanState(overrides: Partial<PiScanSessionState>): PiScanSessionState {
  return {
    phase: "running",
    collectionGuid: "collection-1",
    message: null,
    cardsScanned: 0,
    stopping: false,
    activity: null,
    current: null,
    lastCard: null,
    startedAt: STARTED_AT,
    pausedMs: 0,
    pausedAt: null,
    autoFeed: true,
    ...overrides,
  };
}

function host(overrides: Partial<PiHostSummary>): Pick<PiHostSummary, "connected" | "scanState" | "update"> {
  return { connected: true, scanState: null, update: null, ...overrides };
}

test("a linked Pi's machine id round-trips to its host guid", () => {
  assert.equal(linkedPiHostGuidOfMachine(linkedPiMachineId("abc")), "abc");
  assert.equal(linkedPiHostGuidOfMachine("station-1"), null);
});

test("the hub status puts offline, updating and needing attention ahead of the run phase", () => {
  assert.equal(raspberryPiHubStatus(host({ connected: false, scanState: scanState({}) }), null), "offline");
  assert.equal(
    raspberryPiHubStatus(
      host({
        scanState: scanState({}),
        update: {
          available: true,
          installedVersion: "1.0.0",
          latestVersion: "1.1.0",
          state: { phase: "running", startedAt: 0, message: null },
        } as PiHostSummary["update"],
      }),
      null,
    ),
    "updating",
  );
  assert.equal(raspberryPiHubStatus(host({ scanState: scanState({}) }), { runState: "attention" }), "attention");
  assert.equal(raspberryPiHubStatus(host({ scanState: scanState({ emergencyStopped: true }) }), null), "attention");
  assert.equal(raspberryPiHubStatus(host({ scanState: scanState({ stopping: true }) }), null), "stopping");
  assert.equal(raspberryPiHubStatus(host({ scanState: scanState({}) }), { runState: "running" }), "sorting");
  assert.equal(raspberryPiHubStatus(host({ scanState: scanState({ phase: "paused" }) }), null), "paused");
  assert.equal(raspberryPiHubStatus(host({}), null), "idle");
});

test("run time leaves out pauses, and the rate waits for a full minute of sorting", () => {
  const tenMinutesIn = startedAtMs + 10 * 60_000;
  const state = scanState({ cardsScanned: 80, pausedMs: 2 * 60_000 });
  assert.equal(piScanRunElapsedMs(state, tenMinutesIn), 8 * 60_000);
  assert.equal(piScanCardsPerMinute(state, tenMinutesIn), 10);
  const pausedNow = scanState({ cardsScanned: 80, pausedAt: new Date(startedAtMs + 8 * 60_000).toISOString() });
  assert.equal(piScanRunElapsedMs(pausedNow, tenMinutesIn), 8 * 60_000);
  assert.equal(piScanCardsPerMinute(scanState({ cardsScanned: 5 }), startedAtMs + 30_000), null);
  assert.equal(piScanCardsPerMinute(scanState({ cardsScanned: 0 }), tenMinutesIn), null);
});

test("starting a run needs a collection", () => {
  assert.equal(raspberryPiRunFormSchema.safeParse({ collectionGuid: "", condition: "NM", autoFeed: true }).success, false);
  assert.equal(raspberryPiRunFormSchema.safeParse({ collectionGuid: "c", condition: "LP", autoFeed: false }).success, true);
});
