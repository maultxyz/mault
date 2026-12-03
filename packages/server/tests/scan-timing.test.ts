import assert from "node:assert/strict";
import test from "node:test";
import {
  ScanTiming, SCAN_TIMING_RECORD_LIMIT, SCAN_TIMING_SPAN_LIMIT,
  scanTimingCoveredMs, scanTimingStatistics, scanTimingRecordSchema,
  runScanWorkflow, runScanDisposition, type ScanTimingRecord,
} from "@magic-vault/shared";
import { ScanTimingStore, scanTimingStore } from "../src/lib/scan-timing-store";
import { createPiScanTiming, runWithPiScanTiming, measurePiScan } from "../src/lib/pi-scan/timing";
import { scanTimingsRouter } from "../src/routes/scan-timings";
import { authProvider } from "../src/auth";
import { SERVER_SCAN_ACTOR } from "../src/lib/constants/scan-actor";

function record(): ScanTimingRecord {
  let saved!: ScanTimingRecord;
  const timer = new ScanTiming("browser", "browser-capture", (value) => { saved = value; }, () => 0);
  timer.finish("matched");
  return saved;
}

test("diagnostics are off by default, isolated by organization, capped, and deduplicated", () => {
  const store = new ScanTimingStore();
  const first = record();
  store.append("a", first);
  assert.equal(store.state("a").records.length, 0);
  store.configure("a", true);
  for (let i = 0; i < SCAN_TIMING_RECORD_LIMIT + 2; i++) store.append("a", { ...first, traceId: String(i) });
  store.append("a", { ...first, traceId: String(SCAN_TIMING_RECORD_LIMIT + 1) });
  assert.equal(store.state("a").records.length, SCAN_TIMING_RECORD_LIMIT);
  assert.equal(store.state("a").droppedRecords, 2);
  assert.equal(store.state("b").records.length, 0);
  store.configure("a", false);
  store.append("a", { ...first, traceId: "disabled" });
  assert.equal(store.state("a").records.length, SCAN_TIMING_RECORD_LIMIT);
  assert.equal(store.clear("a").records.length, 0);
});

test("percentiles and overlapping OCR calls use wall-clock coverage", () => {
  assert.equal(scanTimingCoveredMs([
    { stage: "ocrAndTextSearch", startMs: 10, durationMs: 100, outcome: "ok" },
    { stage: "ocrAndTextSearch", startMs: 60, durationMs: 100, outcome: "ok" },
  ]), 150);
  assert.deepEqual(scanTimingStatistics([40, 10, 30, 20]), { count: 4, average: 25, median: 25, p95: 40, maximum: 40 });
});

test("records cap spans and preserve pending work without falsely confirming sorting", async () => {
  let saved!: ScanTimingRecord;
  const timing = new ScanTiming("browser", "browser-capture", (value) => { saved = value; }, () => 5);
  for (let i = 0; i < SCAN_TIMING_SPAN_LIMIT + 1; i++) timing.measure("embedding", () => 42);
  const finishPending = timing.start("identify");
  timing.finish("control");
  finishPending("ok");
  assert.equal(saved.spans.length, SCAN_TIMING_SPAN_LIMIT);
  assert.equal(saved.truncated, true);
  assert.deepEqual(saved.pendingStages, ["identify"]);
  assert.equal(saved.sortedAtMs, null);
  assert.equal(scanTimingRecordSchema.safeParse(saved).success, true);
  assert.equal(scanTimingRecordSchema.safeParse({ ...saved, totalMs: -1 }).success, false);
  assert.equal(scanTimingRecordSchema.safeParse({ ...saved, spans: Array(SCAN_TIMING_SPAN_LIMIT + 1).fill(saved.spans[0]) }).success, false);
});

test("headless collection needs no browser and disabling excludes in-flight reports", async () => {
  const org = "timing-headless-test";
  assert.equal(createPiScanTiming(org, "session", "feed-request"), undefined);
  scanTimingStore.configure(org, true);
  const timing = createPiScanTiming(org, "session", "feed-request")!;
  await runWithPiScanTiming(timing, () => measurePiScan("route", async () => {}));
  timing.finish("matched");
  const state = scanTimingStore.state(org);
  assert.equal(state.records.length, 1);
  assert.equal(state.records[0].sessionId, "session");
  assert.notEqual(state.records[0].sortedAtMs, null);
  const inFlight = createPiScanTiming(org, "session", "feed-request")!;
  scanTimingStore.configure(org, false);
  inFlight.finish("matched");
  assert.equal(scanTimingStore.state(org).records.length, 1);
  scanTimingStore.organizations.delete(org);
});

test("shared instrumentation preserves control-card precedence and disposition order", async () => {
  const events: string[] = [];
  const timing = new ScanTiming("browser", "browser-capture", () => {});
  const outcome = await runScanWorkflow({
    timing, controlStage: "before-identify", capture: async () => "frame",
    readControl: () => "mault-control:v1:autoFeed=0", applyControl: () => { events.push("control"); },
    identify: async () => { events.push("identify"); return null; }, card: () => null,
    isRemoval: () => false, remove: () => {}, isDuplicate: () => false, duplicate: () => {},
    matched: () => {}, unmatched: () => {},
  });
  assert.equal(outcome, "control");
  assert.deepEqual(events, ["control"]);
  await runScanDisposition({
    timing, prepare: () => ({ action: "route" as const }), hold: async () => false,
    assign: () => { events.push("assign"); }, pick: () => {}, route: () => { events.push("route"); },
    persist: () => { events.push("persist"); }, complete: () => { events.push("complete"); },
  });
  assert.deepEqual(events, ["control", "assign", "route", "persist", "complete"]);
});

test("report endpoints require membership, enforce bounds, and keep organizations separate", async (t) => {
  t.mock.method(authProvider, "getUserRole", async () => "user");
  t.mock.method(authProvider, "resolveOrgMembership", async (_user, org) => org === "timing-denied" ? null : { role: "owner" });
  const call = (org: string, method = "GET", body?: unknown) => scanTimingsRouter.request("/", {
    method, headers: { "X-Org-Id": org, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  }, { [SERVER_SCAN_ACTOR]: { userId: "timing-test-user", orgId: org } });
  assert.equal((await scanTimingsRouter.request("/")).status, 401);
  assert.equal((await call("timing-denied")).status, 403);
  assert.equal((await call("timing-api-a", "PUT", { enabled: true })).status, 200);
  assert.equal((await call("timing-api-a", "POST", record())).status, 200);
  const a = await (await call("timing-api-a")).json();
  const b = await (await call("timing-api-b")).json();
  assert.equal(a.data.records.length, 1);
  assert.equal(b.data.records.length, 0);
  assert.equal((await call("timing-api-a", "POST", { ...record(), source: "host" })).status, 400);
  assert.equal((await call("timing-api-a", "PUT", { enabled: "yes" })).status, 400);
  assert.equal((await call("timing-api-a", "POST", { ...record(), extra: "x".repeat(40_000) })).status, 413);
  scanTimingStore.organizations.delete("timing-api-a");
});
