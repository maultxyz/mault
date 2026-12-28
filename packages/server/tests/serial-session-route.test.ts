import assert from "node:assert/strict";
import { test } from "node:test";
import {
  FEEDER_RESPONSE_TIMEOUT_MS,
  routeOptionsForFirmware,
  routeResponseTimeoutMs,
  SerialSession,
  type SerialSessionTransport,
} from "@magic-vault/shared";

function sessionWith(replyTo: (command: Record<string, unknown>) => object) {
  const sent: Record<string, unknown>[] = [];
  let deliver: (chunk: Uint8Array) => void = () => {};
  const transport: SerialSessionTransport = {
    write: async (data) => {
      const command = JSON.parse(new TextDecoder().decode(data)) as Record<string, unknown>;
      sent.push(command);
      const reply = { seq: command.seq, ...replyTo(command) };
      queueMicrotask(() => deliver(new TextEncoder().encode(`${JSON.stringify(reply)}\n`)));
    },
    onData: (listener) => {
      deliver = listener;
    },
  };
  const session = new SerialSession<SerialSessionTransport>({
    createDecoder: () => new TextDecoder(),
    encodeText: (text) => new TextEncoder().encode(text),
    maxCommLogEntries: 10,
  });
  session.attach(transport);
  return { session, sent };
}

const route = { binNumber: 3, module: 2, direction: "left" as const };

test("a scan route never reaches firmware when module 1 has no card", async () => {
  const { session, sent } = sessionWith(() => ({ status: "ok", ir: [false, false, false] }));
  const reply = await session.sendRoute(route, { requireLoadedCard: true });
  assert.deepEqual(reply, { noLoadedCard: true });
  assert.ok(sent.every((command) => !("route" in command)));
});

test("routes queued behind a missing card are skipped", async () => {
  const { session, sent } = sessionWith(() => ({ status: "ok", ir: [false] }));
  const first = session.sendRoute(route, { requireLoadedCard: true });
  const second = session.sendRoute(route, { requireLoadedCard: true });
  assert.deepEqual(await first, { noLoadedCard: true });
  assert.deepEqual(await second, { skipped: true });
  assert.equal(sent.length, 1);
});

test("a scan route checks module 1 and then routes the loaded card", async () => {
  const { session, sent } = sessionWith((command) =>
    "readIR" in command
      ? { status: "ok", ir: [true, false, false] }
      : { status: "routed", module: 2, direction: "left", fedNext: true },
  );
  const reply = await session.sendRoute(route, { requireLoadedCard: true, feedNext: true });
  assert.equal((reply as Record<string, unknown>).status, "routed");
  assert.deepEqual(
    sent.map(({ seq: _seq, ...command }) => command),
    [{ readIR: true }, { route: { module: 2, direction: "left", feedNext: true } }],
  );
});

test("calibration routes still go straight to firmware", async () => {
  const { session, sent } = sessionWith(() => ({ status: "routed" }));
  await session.sendRoute(route);
  assert.equal(sent.length, 1);
  assert.ok("route" in sent[0]);
});

test("an emergency stop reaches firmware mid-route and skips queued routes", async () => {
  const sent: Record<string, unknown>[] = [];
  let deliver: (chunk: Uint8Array) => void = () => {};
  const reply = (payload: object) =>
    deliver(new TextEncoder().encode(`${JSON.stringify(payload)}\n`));
  const session = new SerialSession<SerialSessionTransport>({
    createDecoder: () => new TextDecoder(),
    encodeText: (text) => new TextEncoder().encode(text),
    maxCommLogEntries: 10,
  });
  session.attach({
    write: async (data) => {
      const command = JSON.parse(new TextDecoder().decode(data)) as Record<string, unknown>;
      sent.push(command);
      if ("stop" in command) {
        const routing = sent.find((entry) => "route" in entry);
        queueMicrotask(() => {
          reply({ seq: command.seq, status: "stopped" });
          reply({ seq: routing?.seq, error: "stopped" });
        });
      }
    },
    onData: (listener) => {
      deliver = listener;
    },
  });
  const first = session.sendRoute(route);
  const second = session.sendRoute(route);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(session.isRunningExclusiveCommand(), true);
  assert.equal(await session.sendEmergencyStop(), true);
  assert.deepEqual(await first, { error: "stopped", seq: sent[0].seq });
  assert.deepEqual(await second, { skipped: true });
  assert.equal(sent.filter((command) => "route" in command).length, 1);
});

test("firmware that checks module 1 itself gets the route without a sensor read", async () => {
  const { session, sent } = sessionWith(() => ({ status: "routed", module: 2, direction: "left" }));
  const reply = await session.sendRoute(route, {
    requireLoadedCard: true,
    firmwareChecksLoadedCard: true,
  });
  assert.equal((reply as Record<string, unknown>).status, "routed");
  assert.deepEqual(
    sent.map(({ seq: _seq, ...command }) => command),
    [{ route: { module: 2, direction: "left", requireLoaded: true } }],
  );
});

test("a calibration route never asks firmware to require a loaded card", async () => {
  const { session, sent } = sessionWith(() => ({ status: "routed" }));
  await session.sendRoute(route, { firmwareChecksLoadedCard: true });
  assert.deepEqual(
    sent.map(({ seq: _seq, ...command }) => command),
    [{ route: { module: 2, direction: "left" } }],
  );
});

test("a firmware no-card refusal skips the routes queued behind it", async () => {
  const { session, sent } = sessionWith(() => ({
    error: "no card loaded at module 1",
    noLoadedCard: true,
  }));
  const options = { requireLoadedCard: true, firmwareChecksLoadedCard: true };
  const first = session.sendRoute(route, options);
  const second = session.sendRoute(route, options);
  assert.equal(((await first) as Record<string, unknown>).noLoadedCard, true);
  assert.deepEqual(await second, { skipped: true });
  assert.equal(sent.length, 1);
});

test("route timeouts cover jam recovery for every module the card passes, plus a pipelined feed", () => {
  const firstModule = routeResponseTimeoutMs(
    { binNumber: 1, module: 1, direction: "left" },
    true,
  );
  const fifthModule = routeResponseTimeoutMs(
    { binNumber: 9, module: 5, direction: "left" },
    false,
  );
  const fifthModuleWithFeed = routeResponseTimeoutMs(
    { binNumber: 9, module: 5, direction: "left" },
    true,
  );
  assert.equal(firstModule, 15_000);
  assert.ok(fifthModule >= 30_000);
  assert.ok(fifthModuleWithFeed - fifthModule >= FEEDER_RESPONSE_TIMEOUT_MS);
});

test("a route waits for a running command instead of failing", async () => {
  const { session, sent } = sessionWith(() => ({ status: "routed" }));
  let finishCheck = () => {};
  const check = session.runExclusive(
    () => new Promise<void>((resolve) => (finishCheck = resolve)),
    () => "busy",
  );
  const routed = session.sendRoute(route);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(sent.length, 0);
  finishCheck();
  await check;
  assert.equal(((await routed) as Record<string, unknown>).status, "routed");
  assert.equal(sent.length, 1);
});

test("a route asks firmware to announce module 1 clearing only without a pipelined feed", async () => {
  const { session, sent } = sessionWith(() => ({
    status: "routed",
    module: 2,
    direction: "left",
  }));
  await session.sendRoute(route, { announceModuleOneClear: true });
  await session.sendRoute(route, { announceModuleOneClear: true, feedNext: true });
  await session.sendRoute({ binNumber: 1, module: 1, direction: "left" }, { announceModuleOneClear: true });
  const routes = sent.map((command) => command.route as Record<string, unknown>);
  assert.equal(routes[0].announceClear, true);
  assert.equal(routes[1].announceClear, undefined);
  assert.equal(routes[1].feedNext, true);
  assert.equal(routes[2].announceClear, undefined);
});

function manualSession() {
  const sent: Record<string, unknown>[] = [];
  let deliver: (chunk: Uint8Array) => void = () => {};
  const session = new SerialSession<SerialSessionTransport>({
    createDecoder: () => new TextDecoder(),
    encodeText: (text) => new TextEncoder().encode(text),
    maxCommLogEntries: 10,
  });
  session.attach({
    write: async (data) => {
      sent.push(JSON.parse(new TextDecoder().decode(data)) as Record<string, unknown>);
    },
    onData: (listener) => {
      deliver = listener;
    },
  });
  const receive = async (payload: object) => {
    deliver(new TextEncoder().encode(`${JSON.stringify(payload)}\n`));
    await settle();
  };
  return { session, sent, receive };
}

const settle = () => new Promise((resolve) => setImmediate(resolve));
const fedEvent = { event: "fed", status: "ok", detected: true, empty: false };
const overlapping = routeOptionsForFirmware(
  { feedNext: true, requireLoadedCard: true, overlap: true },
  "2.17.0",
);

test("an overlapping route lets the next one start at the fed event and keeps each reply apart", async () => {
  const { session, sent, receive } = manualSession();
  const first = session.sendRoute(route, overlapping);
  const second = session.sendRoute({ ...route, module: 3 }, overlapping);
  await settle();
  assert.equal(sent.length, 1);
  assert.equal((sent[0].route as Record<string, unknown>).overlap, true);
  await receive(fedEvent);
  assert.equal(sent.length, 2);
  await receive({ seq: sent[1].seq, status: "routed", module: 3 });
  await receive({ seq: sent[0].seq, status: "routed", module: 2 });
  assert.equal((await first as Record<string, unknown>).module, 2);
  assert.equal((await second as Record<string, unknown>).module, 3);
});

test("a neutral reset waits until every overlapping route has answered", async () => {
  const { session, sent, receive } = manualSession();
  const first = session.sendRoute(route, overlapping);
  await settle();
  await receive(fedEvent);
  const neutral = session.sendNeutral();
  await settle();
  assert.equal(sent.length, 1);
  await receive({ seq: sent[0].seq, status: "routed" });
  await first;
  assert.equal(sent.length, 2);
  await receive({ seq: sent[1].seq, status: "ok" });
  assert.equal(await neutral, true);
});

test("a route queued behind a failed overlapping route is skipped, and a later one runs", async () => {
  const { session, sent, receive } = manualSession();
  const first = session.sendRoute(route, overlapping);
  const second = session.sendRoute(route, overlapping);
  await settle();
  await receive({ seq: sent[0].seq, error: "timeout: no card detected at module 2" });
  await first;
  assert.deepEqual(await second, { skipped: true });
  const later = session.sendRoute(route, overlapping);
  await settle();
  assert.equal(sent.length, 2);
  await receive({ seq: sent[1].seq, status: "routed" });
  await later;
});

test("a plain route still holds the next one back until its final reply", async () => {
  const { session, sent, receive } = manualSession();
  const first = session.sendRoute(route, { feedNext: true });
  const second = session.sendRoute(route, { feedNext: true });
  await settle();
  await receive(fedEvent);
  assert.equal(sent.length, 1);
  await receive({ seq: sent[0].seq, status: "routed" });
  assert.equal(sent.length, 2);
  await receive({ seq: sent[1].seq, status: "routed" });
  await Promise.all([first, second]);
});

test("only capable firmware overlaps routes, and the Pi controller takes one at a time", () => {
  const overlapOf = (version: string | null) => {
    const options = routeOptionsForFirmware({ overlap: true }, version);
    return [options.overlap, options.acceptsNextRouteAfterFeed];
  };
  assert.deepEqual(overlapOf("2.17.0"), [true, true]);
  assert.deepEqual(overlapOf("2.16.2"), [false, false]);
  assert.deepEqual(overlapOf("pi-0.5.0"), [true, false]);
  assert.deepEqual(overlapOf("pi-0.4.0"), [false, false]);
  assert.deepEqual(overlapOf(null), [false, false]);
  assert.equal(routeOptionsForFirmware({}, "2.17.0").overlap, false);
});
