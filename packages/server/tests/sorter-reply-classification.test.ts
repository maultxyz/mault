import assert from "node:assert/strict";
import { test } from "node:test";
import {
  classifyFeedReply,
  classifyRouteReply,
  isFirmwareFeatureSupported,
  sorterWifiUpdateUrl,
  statusDiagnostics,
  statusWifiUpdate,
} from "@magic-vault/shared";

test("route replies classify in firmware precedence order", () => {
  assert.deepEqual(classifyRouteReply(null), { kind: "noReply" });
  assert.deepEqual(classifyRouteReply({ error: "stopped" }), { kind: "stopped" });
  assert.deepEqual(classifyRouteReply({ skipped: true }), { kind: "skipped" });
  assert.deepEqual(classifyRouteReply({ noLoadedCard: true }), { kind: "noLoadedCard" });
  assert.deepEqual(classifyRouteReply({ empty: true, error: "empty" }), { kind: "hopperEmpty" });
  assert.deepEqual(classifyRouteReply({ status: "routed" }), { kind: "routed", fedNext: false });
  assert.deepEqual(classifyRouteReply({ status: "routed", fedNext: true }), { kind: "routed", fedNext: true });
});

test("only a card lost between modules is a jam", () => {
  assert.deepEqual(
    classifyRouteReply({ error: "timeout: no card detected at module 3" }),
    { kind: "jam", module: 3 },
  );
  assert.deepEqual(
    classifyRouteReply({ error: "timeout: feeder did not deliver card to module 1" }),
    { kind: "error", message: "timeout: feeder did not deliver card to module 1" },
  );
});

test("feed replies honor ignored IR sensors", () => {
  assert.deepEqual(classifyFeedReply(null), { kind: "noReply" });
  assert.deepEqual(classifyFeedReply({ error: "stopped" }), { kind: "stopped" });
  assert.deepEqual(classifyFeedReply({ empty: true }), { kind: "hopperEmpty" });
  assert.deepEqual(classifyFeedReply({ error: "timeout" }), { kind: "error", message: "timeout" });
  assert.deepEqual(classifyFeedReply({ detected: false }), { kind: "noCardDetected" });
  assert.deepEqual(classifyFeedReply({ detected: true }), { kind: "cardArrived" });
  const ignoring = { ignoreIrSensors: true };
  assert.deepEqual(classifyFeedReply({ empty: true }, ignoring), { kind: "cardArrived" });
  assert.deepEqual(classifyFeedReply({ detected: false }, ignoring), { kind: "cardArrived" });
  assert.deepEqual(classifyFeedReply({ empty: true, error: "x" }, ignoring), { kind: "error", message: "x" });
});

test("a card left in its module after two pushes is a jam at that module", () => {
  assert.deepEqual(classifyRouteReply({ error: "push_failed", module: 2, reason: "x" }), { kind: "jam", module: 2 });
});

test("route errors show the firmware's reason when it gives one", () => {
  assert.deepEqual(
    classifyRouteReply({ error: "servo_write_failed", reason: "check the PCA9685 wiring" }),
    { kind: "error", message: "check the PCA9685 wiring" },
  );
});

test("sorter diagnostics need firmware that reports dropped servo writes", () => {
  assert.equal(statusDiagnostics({ uptimeMs: 5, servoWriteFailures: 2 }), null);
  assert.deepEqual(
    statusDiagnostics({ uptimeMs: 5, servoWriteFailures: 2, servoWritesDropped: 1, abnormalResets: 3, safeBoot: true, freeHeap: 2048 }),
    { servoWriteFailures: 2, servoWritesDropped: 1, abnormalResets: 3, safeBoot: true, cloudRepliesDropped: null, freeHeap: 2048, minFreeHeap: null },
  );
});

test("Wi-Fi update status reads only known states", () => {
  assert.equal(statusWifiUpdate({ ota: "surprise" }), null);
  assert.equal(statusWifiUpdate({}), null);
  assert.deepEqual(statusWifiUpdate({ ota: "downloading", otaProgress: 40 }), { state: "downloading", progress: 40, error: null });
  assert.deepEqual(statusWifiUpdate({ ota: "failed", otaError: "verify_failed" }), { state: "failed", progress: 0, error: "verify_failed" });
});

test("Wi-Fi updates download from the server the sorter is linked to", () => {
  assert.equal(
    sorterWifiUpdateUrl("https://mault.example/", "2.18.0"),
    "https://mault.example/api/public/firmware-releases/2.18.0/esp32.bin",
  );
  assert.equal(sorterWifiUpdateUrl("https://" + "a".repeat(200), "2.18.0"), null);
});

test("Wi-Fi updates and card settle time need firmware 2.18.0, and Pis never update over Wi-Fi", () => {
  assert.equal(isFirmwareFeatureSupported("2.17.0", "wifiFirmwareUpdate"), false);
  assert.equal(isFirmwareFeatureSupported("2.18.0", "wifiFirmwareUpdate"), true);
  assert.equal(isFirmwareFeatureSupported("2.18.0", "cardSettleDelay"), true);
  assert.equal(isFirmwareFeatureSupported("pi-0.6.0", "wifiFirmwareUpdate"), false);
  assert.equal(isFirmwareFeatureSupported("pi-0.5.0", "cardSettleDelay"), false);
  assert.equal(isFirmwareFeatureSupported("pi-0.6.0", "cardSettleDelay"), true);
});
