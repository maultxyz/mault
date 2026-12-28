import { describe, expect, it, vi } from "vitest";
import type { RouteCardToBinParams } from "@/lib/interfaces/scanner";
import { routeCardToBin } from "./route-card-to-bin";

vi.mock("@/features/notifications/api/notification-settings", () => ({
  reportSerialEvent: vi.fn(),
}));

function routeParams(
  response: unknown,
  overrides: Partial<RouteCardToBinParams> = {},
): RouteCardToBinParams {
  return {
    route: { binNumber: 3, module: 2, direction: "left" },
    sendRoute: vi.fn().mockResolvedValue(response),
    toast: { error: vi.fn(), success: vi.fn() } as unknown as RouteCardToBinParams["toast"],
    t: ((key: string) => key) as RouteCardToBinParams["t"],
    failedKey: "scannedCards.routingFailed",
    collectionGuid: "collection",
    isAutoFeedEnabled: () => true,
    isPipelinedFeedEnabled: () => false,
    pause: vi.fn(),
    triggerAutoFeedAfterRoutedCard: vi.fn().mockResolvedValue(undefined),
    onJam: vi.fn(),
    ...overrides,
  };
}

describe("routeCardToBin", () => {
  it("confirms diagnostic sorting only for a successful hardware reply", async () => {
    const onRouted = vi.fn();
    await routeCardToBin(routeParams({ status: "routed" }, { onRouted }));
    expect(onRouted).toHaveBeenCalledTimes(1);
    onRouted.mockClear();
    await routeCardToBin(routeParams({ error: "jam" }, { onRouted }));
    expect(onRouted).not.toHaveBeenCalled();
  });

  it("reports only a confirmed route as routed, so a failed one is never saved", async () => {
    expect(await routeCardToBin(routeParams({ status: "routed" }))).toBe(true);
    for (const reply of [
      null,
      { skipped: true },
      { error: "stopped" },
      { error: "timeout: no card detected at module 3" },
      { error: "no card loaded at module 1", noLoadedCard: true },
      { error: "busy" },
    ]) {
      const params = routeParams(reply);
      expect(await routeCardToBin(params)).toBe(false);
      expect(params.pause).toHaveBeenCalledTimes(1);
    }
  });

  it("asks for overlapping routes only while fast sorting is on", async () => {
    const plain = routeParams({ status: "routed" });
    await routeCardToBin(plain);
    expect(plain.sendRoute).toHaveBeenCalledWith(plain.route, expect.objectContaining({ overlap: false }));
    const fast = routeParams({ status: "routed" }, { isOverlappingRoutesEnabled: () => true });
    await routeCardToBin(fast);
    expect(fast.sendRoute).toHaveBeenCalledWith(fast.route, expect.objectContaining({ overlap: true }));
  });

  it("feeds the next card through the module 1 check after a routed card", async () => {
    const params = routeParams({ status: "routed" });
    await routeCardToBin(params);
    expect(params.triggerAutoFeedAfterRoutedCard).toHaveBeenCalledTimes(1);
    expect(params.pause).not.toHaveBeenCalled();
  });

  it("leaves the feed to firmware when the route already fed the next card", async () => {
    const params = routeParams({ status: "routed", fedNext: true });
    await routeCardToBin(params);
    expect(params.triggerAutoFeedAfterRoutedCard).not.toHaveBeenCalled();
  });

  it("hands the next feed to the caller instead of feeding when it is deferred", async () => {
    let deferredFeed: (() => Promise<void>) | null = null;
    const params = routeParams(
      { status: "routed" },
      {
        deferNextFeed: (feedNextCard) => {
          deferredFeed = feedNextCard;
        },
      },
    );
    await routeCardToBin(params);
    expect(params.triggerAutoFeedAfterRoutedCard).not.toHaveBeenCalled();
    expect(deferredFeed).toBe(params.triggerAutoFeedAfterRoutedCard);
  });

  it("never defers a feed after a failed route", async () => {
    const deferNextFeed = vi.fn();
    const params = routeParams({ error: "jam" }, { deferNextFeed });
    await routeCardToBin(params);
    expect(deferNextFeed).not.toHaveBeenCalled();
  });

  it("does not feed after a failed route", async () => {
    const params = routeParams({ error: "timeout: no card detected at module 2" });
    await routeCardToBin(params);
    expect(params.triggerAutoFeedAfterRoutedCard).not.toHaveBeenCalled();
    expect(params.pause).toHaveBeenCalledTimes(1);
  });
});
