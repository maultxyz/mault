import assert from "node:assert/strict";
import { test } from "node:test";
import {
  runScanWorkflow,
  scanSecondAttemptReason,
  type PlayingCardWithDistance,
  type ScanSecondAttemptChoice,
  type ScanSecondAttemptReason,
  type ScanWorkflowAdapter,
} from "@magic-vault/shared";

type Outcome = { card: PlayingCardWithDistance | null; isAmbiguous: boolean };

const card = { id: "card" } as PlayingCardWithDistance;

function workflow(
  outcomes: Outcome[],
  choices: ScanSecondAttemptChoice[],
  settings = { pauseOnUnidentifiedScans: true, pauseOnAmbiguousScans: true },
  overrides: Partial<ScanWorkflowAdapter<string, Outcome>> = {},
) {
  const events: string[] = [];
  const holds: ScanSecondAttemptReason[] = [];
  let attempt = 0;
  const adapter: ScanWorkflowAdapter<string, Outcome> = {
    controlStage: "before-identify",
    capture: async () => {
      events.push("capture");
      return "frame";
    },
    readControl: () => null,
    applyControl: () => undefined,
    identify: async () => {
      events.push("identify");
      return outcomes[Math.min(attempt++, outcomes.length - 1)]!;
    },
    card: (outcome) => outcome.card,
    isRemoval: () => false,
    remove: () => {
      events.push("remove");
    },
    isDuplicate: () => false,
    duplicate: () => {
      events.push("duplicate");
    },
    matched: () => {
      events.push("matched");
    },
    unmatched: () => {
      events.push("unmatched");
    },
    secondAttempt: {
      ...settings,
      isAmbiguous: (outcome) => outcome.isAmbiguous,
      hold: async (_outcome, reason) => {
        holds.push(reason);
        events.push(`hold:${reason}`);
        return choices.shift() ?? "sortAnyway";
      },
    },
    ...overrides,
  };
  return { events, holds, run: () => runScanWorkflow(adapter) };
}

const unidentified: Outcome = { card: null, isAmbiguous: false };
const ambiguous: Outcome = { card, isAmbiguous: true };
const confident: Outcome = { card, isAmbiguous: false };

test("trying again recaptures and identifies the same card before routing", async () => {
  const scan = workflow([unidentified, confident], ["tryAgain"]);
  assert.equal(await scan.run(), "matched");
  assert.deepEqual(scan.events, [
    "capture",
    "identify",
    "hold:unidentified",
    "capture",
    "identify",
    "matched",
  ]);
});

test("sorting anyway keeps the unsure result", async () => {
  const missed = workflow([unidentified], ["sortAnyway"]);
  assert.equal(await missed.run(), "unmatched");
  const unsure = workflow([ambiguous], ["sortAnyway"]);
  assert.equal(await unsure.run(), "matched");
  assert.deepEqual(unsure.holds, ["ambiguous"]);
});

test("a second unsure attempt pauses again", async () => {
  const scan = workflow([ambiguous, ambiguous], ["tryAgain", "sortAnyway"]);
  assert.equal(await scan.run(), "matched");
  assert.deepEqual(scan.holds, ["ambiguous", "ambiguous"]);
});

test("stopping during the hold never routes the card", async () => {
  const scan = workflow([unidentified], ["stopped"]);
  assert.equal(await scan.run(), "stopped");
  assert.ok(!scan.events.includes("unmatched"));
});

test("each switch only pauses its own kind of scan", async () => {
  const onlyUnidentified = { pauseOnUnidentifiedScans: true, pauseOnAmbiguousScans: false };
  const unsure = workflow([ambiguous], [], onlyUnidentified);
  assert.equal(await unsure.run(), "matched");
  assert.deepEqual(unsure.holds, []);
  const onlyAmbiguous = { pauseOnUnidentifiedScans: false, pauseOnAmbiguousScans: true };
  const missed = workflow([unidentified], [], onlyAmbiguous);
  assert.equal(await missed.run(), "unmatched");
  assert.deepEqual(missed.holds, []);
  assert.equal(scanSecondAttemptReason(undefined, false, () => true), null);
});

test("removal scans never pause", async () => {
  const scan = workflow([unidentified], [], undefined, { isRemoval: () => true });
  assert.equal(await scan.run(), "removal");
  assert.deepEqual(scan.holds, []);
});

test("pausing on ambiguous scans turns early routing off", async () => {
  let routedEarly = false;
  const scan = workflow([ambiguous], ["sortAnyway"], undefined, {
    identify: async (_frame, offerEarlyRoute) => {
      offerEarlyRoute(ambiguous);
      return ambiguous;
    },
    routeEarly: () => {
      routedEarly = true;
      return true;
    },
  });
  assert.equal(await scan.run(), "matched");
  assert.equal(routedEarly, false);
  assert.deepEqual(scan.holds, ["ambiguous"]);
});
