import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDeferredScanPublication } from "./deferred-scan-publication";

describe("createDeferredScanPublication", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("publishes in order on the next task, after the current microtasks", async () => {
    const order: string[] = [];
    const publication = createDeferredScanPublication();
    publication.defer(() => order.push("list"));
    publication.defer(() => order.push("announcement"));
    await Promise.resolve().then(() => order.push("route sent"));

    expect(order).toEqual(["route sent"]);
    vi.runAllTimers();
    expect(order).toEqual(["route sent", "list", "announcement"]);
  });

  it("publishes at once when flushed and never twice", () => {
    const publish = vi.fn();
    const publication = createDeferredScanPublication();
    publication.defer(publish);

    publication.flush();
    expect(publish).toHaveBeenCalledTimes(1);
    vi.runAllTimers();
    publication.flush();
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
