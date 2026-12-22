import assert from "node:assert/strict";
import { test } from "node:test";
import {
  parsePiCameraHelperRequest,
  piLinkCameraHelperRuntime,
  runPiCameraHelperCommand,
} from "../src/lib/pi-link-device/camera-helper";
import { viewerPreferences } from "../src/routes/pi-hosts/camera";

test("only known camera helper calls with valid bodies are accepted", () => {
  assert.deepEqual(parsePiCameraHelperRequest({ helperAction: "health", cameraId: "/dev/video0" }), {
    action: "health",
    cameraId: "/dev/video0",
    body: null,
  });
  assert.deepEqual(
    parsePiCameraHelperRequest({ helperAction: "focus", body: { mode: "manual", lensPosition: 120, extra: 1 } }),
    { action: "focus", cameraId: undefined, body: { mode: "manual", lensPosition: 120 } },
  );
  assert.equal(parsePiCameraHelperRequest({ helperAction: "stream" }), null);
  assert.equal(parsePiCameraHelperRequest({ helperAction: "health", cameraId: "../etc/passwd" }), null);
  assert.equal(parsePiCameraHelperRequest({ helperAction: "focus", body: { mode: "reset" } }), null);
  assert.equal(parsePiCameraHelperRequest({ helperAction: "zoom", body: { zoomLevel: "big" } }), null);
});

test("camera helper answers are passed back and focus changes wait for a scan to end", async () => {
  const calls: string[] = [];
  piLinkCameraHelperRuntime.fetch = async (url, init) => {
    calls.push(`${init.method} ${url} ${init.body ?? ""}`);
    return new Response(JSON.stringify({ lensPosition: 42 }), { status: 200 });
  };
  const focus = { helperAction: "focus", cameraId: "/dev/video2", body: { mode: "lock" } };
  assert.deepEqual(await runPiCameraHelperCommand(focus, () => false), {
    status: 200,
    body: { success: true, helper: { lensPosition: 42 } },
  });
  assert.deepEqual(calls, ['POST http://127.0.0.1:8765/focus?cameraId=%2Fdev%2Fvideo2 {"mode":"lock"}']);
  const whileScanning = await runPiCameraHelperCommand(focus, () => true);
  assert.equal(whileScanning.status, 409);
  assert.equal(calls.length, 1);
  assert.equal((await runPiCameraHelperCommand({ helperAction: "devices" }, () => true)).status, 200);
  assert.equal((await runPiCameraHelperCommand({ helperAction: "nope" }, () => false)).status, 400);
  piLinkCameraHelperRuntime.fetch = async () => new Response(null, { status: 204 });
  for (const body of [{ mode: "manual", lensPosition: 120, persist: false }, { mode: "auto" }]) {
    assert.deepEqual(await runPiCameraHelperCommand({ helperAction: "focus", body }, () => false), {
      status: 200,
      body: { success: true, helper: {} },
    });
  }
  piLinkCameraHelperRuntime.fetch = async () => {
    throw new Error("helper down");
  };
  assert.equal((await runPiCameraHelperCommand({ helperAction: "health" }, () => false)).status, 503);
});

test("calibration quality is only granted while the feature is on and camera ids are checked", () => {
  assert.deepEqual(viewerPreferences("calibration", "/dev/video0", true), {
    quality: "calibration",
    cameraId: "/dev/video0",
  });
  assert.deepEqual(viewerPreferences("calibration", "/bad", true), { quality: "calibration" });
  assert.deepEqual(viewerPreferences("calibration", "/dev/video0", false), { quality: "preview" });
  assert.deepEqual(viewerPreferences(undefined, undefined, true), { quality: "preview" });
});
