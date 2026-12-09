import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mock, test } from "node:test";
import type { SorterPort } from "../src/lib/interfaces/pi-serial";
import { piSorterBridgeRuntime } from "../src/lib/pi-link-device/sorter-bridge";
import { PI_SCAN_STATUS_TIMEOUT_MS } from "../src/lib/constants/pi-scan";

class RestartingSorterPort extends EventEmitter {
  isOpen = true;
  writes: Record<string, unknown>[] = [];
  write(data: Buffer, callback: (error?: Error) => void) {
    const request = JSON.parse(data.toString()) as Record<string, unknown>;
    this.writes.push(request);
    callback();
    if (this.writes.length === 1) {
      this.emit("data", Buffer.from(`${JSON.stringify({ status: "ready" })}\n`));
      return;
    }
    setImmediate(() =>
      this.emit("data", Buffer.from(`${JSON.stringify({ seq: request.seq, id: "esp-sorter", version: "2.15.0" })}\n`)),
    );
  }
  close() {
    this.isOpen = false;
  }
}

test("the Pi asks a sorter that restarted on port open for its id again", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const port = new RestartingSorterPort();
  const released: unknown[] = [];
  piSorterBridgeRuntime.claim = async () => port as unknown as SorterPort;
  piSorterBridgeRuntime.release = (claimed) => {
    released.push(claimed);
  };
  piSorterBridgeRuntime.wait = async () => {};
  try {
    const identity = piSorterBridgeRuntime.readSorterIdentity();
    for (let tick = 0; tick < 20 && port.writes.length < 2; tick++) {
      await new Promise((resolve) => setImmediate(resolve));
      if (port.writes.length < 2) mock.timers.tick(PI_SCAN_STATUS_TIMEOUT_MS);
    }
    assert.deepEqual(await identity, { hardwareId: "ESP-SORTER", firmwareVersion: "2.15.0" });
    assert.equal(port.writes.length, 2);
    assert.deepEqual(released, [port]);
  } finally {
    mock.timers.reset();
  }
});
