import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createSorterDisplayUpdater,
  isFirmwareFeatureSupported,
  sendSorterDisplayStats,
  sessionCardsPerHour,
  sorterDisplayStats,
  sorterDisplayUpdateDelayMs,
  type SorterDisplayStats,
  type SorterIdleCommandLink,
} from "@magic-vault/shared";

function recordingLink(isBusy = false) {
  const sent: object[] = [];
  const link: SorterIdleCommandLink = {
    runWhenIdle: async (task) => (isBusy ? null : task()),
    sendParsed: async (command) => {
      sent.push(command);
      return { status: "ok" };
    },
  };
  return { link, sent };
}

test("cards per hour matches the scan stats rate and is empty before the timer runs", () => {
  assert.equal(sessionCardsPerHour(10, 0), null);
  assert.equal(sessionCardsPerHour(30, 600_000), 180);
  assert.deepEqual(sorterDisplayStats(4, 0), { cards: 4, cardsPerHour: -1 });
  assert.deepEqual(sorterDisplayStats(30, 600_000), { cards: 30, cardsPerHour: 180 });
});

test("the status screen needs firmware 2.17.0 and never runs on the Pi controller", () => {
  assert.equal(isFirmwareFeatureSupported("2.16.2", "statusDisplay"), false);
  assert.equal(isFirmwareFeatureSupported("2.17.0", "statusDisplay"), true);
  assert.equal(isFirmwareFeatureSupported("pi-0.4.0", "statusDisplay"), false);
});

test("stats are sent as setDisplay only when the firmware supports it and the link is idle", async () => {
  const stats = { cards: 12, cardsPerHour: 340 };
  const older = recordingLink();
  assert.equal(await sendSorterDisplayStats(older.link, "2.16.2", stats), false);
  assert.deepEqual(older.sent, []);

  const busy = recordingLink(true);
  assert.equal(await sendSorterDisplayStats(busy.link, "2.17.0", stats), false);

  const supported = recordingLink();
  assert.equal(await sendSorterDisplayStats(supported.link, "2.17.0", stats), true);
  assert.deepEqual(supported.sent, [{ setDisplay: stats }]);
});

test("the update delay waits out the interval since the last attempt", () => {
  assert.equal(sorterDisplayUpdateDelayMs(Number.NEGATIVE_INFINITY, 1_000, 5_000), 0);
  assert.equal(sorterDisplayUpdateDelayMs(1_000, 3_000, 5_000), 3_000);
  assert.equal(sorterDisplayUpdateDelayMs(1_000, 7_000, 5_000), 0);
});

test("the updater sends the latest stats at most once per interval and skips repeats", async () => {
  const sent: SorterDisplayStats[] = [];
  const updater = createSorterDisplayUpdater(async (stats) => {
    sent.push(stats);
    return true;
  }, 40);
  updater.update({ cards: 1, cardsPerHour: 100 });
  await new Promise((resolve) => setTimeout(resolve, 10));
  updater.update({ cards: 2, cardsPerHour: 120 });
  updater.update({ cards: 3, cardsPerHour: 150 });
  await new Promise((resolve) => setTimeout(resolve, 80));
  updater.update({ cards: 3, cardsPerHour: 150 });
  await new Promise((resolve) => setTimeout(resolve, 80));
  updater.forget();
  assert.deepEqual(sent, [
    { cards: 1, cardsPerHour: 100 },
    { cards: 3, cardsPerHour: 150 },
  ]);
});
