import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applySorterLedState,
  clampSorterLedBrightness,
  lightsSorterLedsWhileScanning,
  SORTER_LED_WARM_UP_MS,
  sorterLedWarmUpRemainingMs,
  wantsSorterLedsOn,
  sorterLedBrightnessPercent,
  sorterLedCommands,
  type SorterIdleCommandLink,
} from "@magic-vault/shared";

function recordingLink(busyTimes = 0) {
  const sent: object[] = [];
  let busyLeft = busyTimes;
  const link: SorterIdleCommandLink = {
    runWhenIdle: async (task) => {
      if (busyLeft > 0) {
        busyLeft -= 1;
        return null;
      }
      return task();
    },
    sendParsed: async (command) => {
      sent.push(command);
      return { status: "ok" };
    },
  };
  return { link, sent };
}

test("turning the lights on sets every strip to white at the saved brightness", () => {
  assert.deepEqual(sorterLedCommands({ isOn: true, brightness: 200 }), [
    { setLed: { strip: 1, on: true, red: 0, green: 0, blue: 0, white: 255, brightness: 200 } },
  ]);
});

test("turning the lights off only switches the strips off", () => {
  assert.deepEqual(sorterLedCommands({ isOn: false, brightness: 200 }), [
    { setLed: { strip: 1, on: false } },
  ]);
});

test("brightness is kept within what the firmware accepts", () => {
  assert.equal(clampSorterLedBrightness(0), 1);
  assert.equal(clampSorterLedBrightness(300), 255);
  assert.equal(clampSorterLedBrightness(127.6), 128);
  assert.equal(sorterLedBrightnessPercent(255), 100);
});

test("lights are only switched on firmware with LED strips", async () => {
  const older = recordingLink();
  assert.equal(await applySorterLedState(older.link, "2.12.0", { isOn: true, brightness: 128 }, () => true), false);
  assert.equal(older.sent.length, 0);

  const piController = recordingLink();
  assert.equal(await applySorterLedState(piController.link, "pi-0.4.0", { isOn: true, brightness: 128 }, () => true), false);
  assert.equal(piController.sent.length, 0);

  const supported = recordingLink();
  assert.equal(await applySorterLedState(supported.link, "2.14.2", { isOn: false, brightness: 128 }, () => true), true);
  assert.equal(supported.sent.length, 1);
});

test("a busy sorter is retried until it is idle, and a newer state cancels the retry", async () => {
  const busy = recordingLink(2);
  assert.equal(await applySorterLedState(busy.link, "2.14.2", { isOn: true, brightness: 64 }, () => true), true);
  assert.equal(busy.sent.length, 1);

  const superseded = recordingLink(5);
  let isStillWanted = true;
  const result = applySorterLedState(superseded.link, "2.14.2", { isOn: true, brightness: 64 }, () => isStillWanted);
  isStillWanted = false;
  assert.equal(await result, false);
  assert.equal(superseded.sent.length, 0);
});

test("a reply that is not ok is retried instead of leaving the lights wrong", async () => {
  const sent: object[] = [];
  const link: SorterIdleCommandLink = {
    runWhenIdle: async (task) => task(),
    sendParsed: async (command) => {
      sent.push(command);
      return sent.length === 1 ? null : { status: "ok" };
    },
  };
  assert.equal(await applySorterLedState(link, "2.14.2", { isOn: true, brightness: 64 }, () => true), true);
  assert.equal(sent.length, 2);
});

test("the scan LED setting only applies while the controls flag is on", () => {
  assert.equal(lightsSorterLedsWhileScanning(false, false), true);
  assert.equal(lightsSorterLedsWhileScanning(true, undefined), true);
  assert.equal(lightsSorterLedsWhileScanning(true, true), true);
  assert.equal(lightsSorterLedsWhileScanning(true, false), false);
});

test("LEDs follow scanning unless someone switched them by hand", () => {
  assert.equal(wantsSorterLedsOn({ manualOverride: null, isScanning: true, lightsWhileScanning: true }), true);
  assert.equal(wantsSorterLedsOn({ manualOverride: null, isScanning: false, lightsWhileScanning: true }), false);
  assert.equal(wantsSorterLedsOn({ manualOverride: null, isScanning: true, lightsWhileScanning: false }), false);
  assert.equal(wantsSorterLedsOn({ manualOverride: false, isScanning: true, lightsWhileScanning: true }), false);
  assert.equal(wantsSorterLedsOn({ manualOverride: true, isScanning: false, lightsWhileScanning: false }), true);
});

test("the first feed waits until the LEDs have been on for the warm-up time", () => {
  assert.equal(sorterLedWarmUpRemainingMs(null, 1_000), 0);
  assert.equal(sorterLedWarmUpRemainingMs(1_000, 1_000), SORTER_LED_WARM_UP_MS);
  assert.equal(sorterLedWarmUpRemainingMs(1_000, 1_200), SORTER_LED_WARM_UP_MS - 200);
  assert.equal(sorterLedWarmUpRemainingMs(1_000, 1_000 + SORTER_LED_WARM_UP_MS + 1), 0);
});
