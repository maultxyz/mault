import { describe, expect, it } from "vitest";
import {
  FOIL_LIGHTING_STATES,
  LEDS_PER_STRIP,
  foilLightingLedUpdates,
} from "@magic-vault/shared";
import {
  dropCardAndFeedNext,
  feedFirstCard,
  runFoilLightingStack,
} from "./foil-lighting-stack";
import type {
  FoilLightingCalibrationStatus,
  FoilLightingNextCardOutcome,
} from "@/lib/interfaces/calibration";

describe("foilLightingLedUpdates", () => {
  it("lights only the chosen LEDs, in white at the given brightness", () => {
    const updates = foilLightingLedUpdates(FOIL_LIGHTING_STATES[0], 200);

    expect(updates).toHaveLength(LEDS_PER_STRIP);
    expect(updates[0]).toEqual({
      strip: 1,
      led: 1,
      on: true,
      red: 0,
      green: 0,
      blue: 0,
      white: 255,
      brightness: 200,
    });
    expect(updates[LEDS_PER_STRIP - 1]).toEqual({
      strip: 1,
      led: LEDS_PER_STRIP,
      on: false,
    });
  });
});

describe("feedFirstCard", () => {
  it("retries a feed that timed out and reports an empty hopper", async () => {
    const feeds: (Record<string, unknown> | null)[] = [
      { status: "ok", detected: false },
      { status: "ok", detected: true },
    ];
    await expect(
      feedFirstCard({ feedOnce: async () => feeds.shift() ?? null, feedRetryCount: 1 }),
    ).resolves.toBe("cardReady");
    await expect(
      feedFirstCard({ feedOnce: async () => ({ empty: true }), feedRetryCount: 1 }),
    ).resolves.toBe("hopperEmpty");
  });
});

describe("runFoilLightingStack", () => {
  function stack(steps: {
    firstCard?: FoilLightingNextCardOutcome;
    measurements?: FoilLightingCalibrationStatus[];
    nextCards: FoilLightingNextCardOutcome[];
    stopAfterMeasuredCount?: number;
    saves?: boolean[];
  }) {
    const events: string[] = [];
    const measurements = [...(steps.measurements ?? [])];
    const nextCards = [...steps.nextCards];
    const saves = [...(steps.saves ?? [])];
    let measuredCount = 0;
    return {
      events,
      input: {
        feedFirstCard: async () => {
          events.push("first");
          return steps.firstCard ?? "cardReady";
        },
        measureCard: async () => {
          events.push("measure");
          measuredCount++;
          return measurements.shift() ?? "measured";
        },
        dropCardAndFeedNext: async () => {
          events.push("next");
          return nextCards.shift() ?? "hopperEmpty";
        },
        finishSavingCard: async () => saves.shift() ?? true,
        isStopRequested: () => measuredCount === steps.stopAfterMeasuredCount,
      },
    };
  }

  it("measures every card until the hopper is empty", async () => {
    const { events, input } = stack({ nextCards: ["cardReady", "hopperEmpty"] });
    await expect(runFoilLightingStack(input)).resolves.toBe("stackDone");
    expect(events).toEqual(["first", "measure", "next", "measure", "next"]);
  });

  it("measures nothing when the hopper starts empty", async () => {
    const { events, input } = stack({ firstCard: "hopperEmpty", nextCards: [] });
    await expect(runFoilLightingStack(input)).resolves.toBe("hopperEmpty");
    expect(events).toEqual(["first"]);
  });

  it("stops at a failed measurement without dropping the card", async () => {
    const { events, input } = stack({ measurements: ["cameraFailed"], nextCards: [] });
    await expect(runFoilLightingStack(input)).resolves.toBe("cameraFailed");
    expect(events).toEqual(["first", "measure"]);
  });

  it("stops before measuring another card when a save failed", async () => {
    const { events, input } = stack({
      nextCards: ["cardReady", "cardReady"],
      saves: [true, false],
    });
    await expect(runFoilLightingStack(input)).resolves.toBe("saveFailed");
    expect(events).toEqual(["first", "measure", "next", "measure", "next"]);
  });

  it("reports a failed save of the last card, but a jam first", async () => {
    const last = stack({ nextCards: ["hopperEmpty"], saves: [false] });
    await expect(runFoilLightingStack(last.input)).resolves.toBe("saveFailed");
    const jammed = stack({ nextCards: ["cardStuck"], saves: [false] });
    await expect(runFoilLightingStack(jammed.input)).resolves.toBe("cardStuck");
  });

  it("stops at a jam", async () => {
    const { input } = stack({ nextCards: ["dropFailed"] });
    await expect(runFoilLightingStack(input)).resolves.toBe("dropFailed");
  });

  it("stops when asked, with the next card left unmeasured", async () => {
    const { events, input } = stack({
      nextCards: ["cardReady", "cardReady"],
      stopAfterMeasuredCount: 1,
    });
    await expect(runFoilLightingStack(input)).resolves.toBe("stackStopped");
    expect(events).toEqual(["first", "measure", "next"]);
  });
});

describe("dropCardAndFeedNext", () => {
  function sorter(replies: {
    route: unknown;
    sensors?: { ir: boolean[] };
    feeds?: (Record<string, unknown> | null)[];
  }) {
    const commands: string[] = [];
    const feeds = [...(replies.feeds ?? [{ status: "ok", detected: true }])];
    return {
      commands,
      input: {
        routeCardToBottomBin: async () => {
          commands.push("route");
          return replies.route;
        },
        readSensors: async () => {
          commands.push("readIR");
          return replies.sensors ?? { ir: [false] };
        },
        feedOnce: async () => {
          commands.push("feed");
          return feeds.shift() ?? null;
        },
        feedRetryCount: 1,
      },
    };
  }

  it("drops the card before feeding the next one", async () => {
    const { commands, input } = sorter({ route: { status: "ok" } });
    await expect(dropCardAndFeedNext(input)).resolves.toBe("cardReady");
    expect(commands).toEqual(["route", "readIR", "feed"]);
  });

  it("feeds the first card when the scanner is empty", async () => {
    const { input } = sorter({ route: { noLoadedCard: true } });
    await expect(dropCardAndFeedNext(input)).resolves.toBe("cardReady");
  });

  it("never feeds onto a card that failed to drop", async () => {
    const jammed = sorter({ route: { error: "timeout at module 2" } });
    await expect(dropCardAndFeedNext(jammed.input)).resolves.toBe("dropFailed");
    expect(jammed.commands).toEqual(["route"]);

    const stuck = sorter({ route: { status: "ok" }, sensors: { ir: [true] } });
    await expect(dropCardAndFeedNext(stuck.input)).resolves.toBe("cardStuck");
    expect(stuck.commands).toEqual(["route", "readIR"]);
  });

  it("reports an empty hopper and a feed that never arrives", async () => {
    const empty = sorter({ route: { status: "ok" }, feeds: [{ empty: true }] });
    await expect(dropCardAndFeedNext(empty.input)).resolves.toBe("hopperEmpty");

    const silent = sorter({ route: { status: "ok" }, feeds: [null] });
    await expect(dropCardAndFeedNext(silent.input)).resolves.toBe("feedFailed");
  });
});
