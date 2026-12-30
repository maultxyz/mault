import { businessKeys } from "@/features/business/api/business";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ScannedCardsProvider, useScannedCards } from "./use-scanned-cards";
import type {
  MatchedScanDetails,
  PickList,
  PlayingCardWithDistance,
} from "@magic-vault/shared";
import type { EarlyRoutedScan } from "@/lib/interfaces/scanner";

const mocks = vi.hoisted(() => ({
  ledRulePlayer: { playForCard: vi.fn(), playForEvent: vi.fn() },
  sorterIsReady: true,
  handScanBins: false,
  collection: {
    guid: "collection",
    game: { guid: "game", key: "mtg", foilTypes: [] },
  },
  configs: [
    {
      guid: "bin",
      binNumber: 1,
      isCatchAll: true,
      lastEmptiedAt: null as number | null,
      pickList: null as PickList | null,
      rules: { operator: "and", conditions: [] },
    },
  ],
  selectedSet: { scanOnly: true, scanOnlyBin: 1, skipSaving: false },
  levels: [{ binNumber: 1, count: 0, capacity: 1 }],
  countsUpdatedAt: 0,
  route: vi.fn(),
  save: vi.fn(),
  saveUnmatched: vi.fn(),
  sortOnly: vi.fn(),
  setCondition: vi.fn(),
  setFoil: vi.fn(),
  recordPick: vi.fn(),
  pause: vi.fn(),
  pauseForAttention: vi.fn(),
  reportStationAttention: vi.fn(),
  sound: { playForCard: vi.fn(), playForEvent: vi.fn() },
  queryClient: {
    setQueryData: vi.fn(),
    invalidateQueries: vi.fn(),
    getQueryData: vi.fn(),
  },
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    dismiss: vi.fn(),
  },
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock("@tanstack/react-query", () => ({
  queryOptions: (value: unknown) => value,
  useQuery: () => ({ data: undefined }),
  useQueryClient: () => mocks.queryClient,
}));
vi.mock("@/features/billing/api/billing", () => ({
  billingQueryOptions: () => ({ queryKey: ["billing"] }),
}));
vi.mock("@/features/billing/lib/support-prompt", () => ({
  recordSupportPromptScan: vi.fn(),
}));
vi.mock("@/features/bins/api/use-bin-configs", () => ({
  useBinConfigs: () => ({
    configs: mocks.configs,
    ruleFieldDefinitions: [
      {
        field: "name",
        label: "Name",
        type: "string",
        path: "name",
        operators: [],
      },
    ],
    selectedSet: mocks.selectedSet,
    save: vi.fn(),
    saveUnmatched: vi.fn(),
    emptyBin: vi.fn(),
  }),
}));
vi.mock("@/features/bins/api/use-pick-list", () => ({
  recordPickListFound: mocks.recordPick,
  setBinPickListInCache: vi.fn(),
}));
vi.mock("@/features/calibration/api/use-feeder-config", () => ({
  useFeederConfig: () => ({ feederConfig: { feedRetryCount: 0 } }),
}));
vi.mock("@/features/calibration/api/use-bin-routes", () => ({
  useBinRoutes: () => ({
    routes: [{ binNumber: 1, module: 1, direction: "left" }],
  }),
}));
vi.mock("@/features/calibration/api/use-device", () => ({
  useDevice: () => ({ guid: "device" }),
}));
vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({ activeCollection: mocks.collection }),
}));
vi.mock("@/features/collections/api/collection-cards", () => ({
  loadBinContents: async () => [],
  loadUnmatchedCardsPreview: async () => ({ cards: [], total: 0 }),
}));
vi.mock("@/features/collections/api/collections", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadUnmatchedCards: async () => ({ data: { cards: [], total: 0 } }),
  releaseScanLock: async () => {},
  recordSortOnlyScan: mocks.sortOnly,
  setCollectionCardsCondition: mocks.setCondition,
  setCollectionCardsFoilType: mocks.setFoil,
}));
vi.mock("@/features/collections/lib/card-page-cache", () => ({
  invalidateCollectionCards: vi.fn(),
  updateInCardPages: vi.fn(),
  findInCardPages: vi.fn(),
  findSingleCardInCache: vi.fn(),
  addScannedCardToCollectionCardCaches: vi.fn(),
  refreshCollectionCardsAfterScanSave: vi.fn(),
  invalidateBinCounts: vi.fn(),
  invalidateUnmatchedCards: vi.fn(),
}));
vi.mock("@/features/companies/api/org-settings", () => ({
  orgSettingsQueryOptions: () => ({}),
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org" } }),
}));
vi.mock("./use-pi-scan-settings", () => ({ usePiScanSettings: () => ({}) }));
vi.mock("./use-auto-feed", () => ({
  useAutoFeed: () => ({
    pause: mocks.pause,
    pauseForAttention: mocks.pauseForAttention,
    resume: vi.fn(),
    isAutoFeedEnabled: () => false,
    isPipelinedFeedEnabled: () => false,
  }),
}));
vi.mock("./use-deploy-pause", () => ({ useDeployScanPause: vi.fn() }));
vi.mock("./use-computed-bin-fill-levels", () => ({
  useComputedBinFillLevels: () => ({
    levels: mocks.levels,
    countsUpdatedAt: mocks.countsUpdatedAt,
  }),
}));
vi.mock("./use-jam-toast", () => ({ useJamToast: () => vi.fn() }));
vi.mock("./use-pending-scan-saves", () => ({
  usePendingScanSaves: () => ({
    saveCard: mocks.save,
    saveUnmatched: mocks.saveUnmatched,
  }),
}));
vi.mock("@/hooks/use-pi-host", () => ({ usePiHost: () => false }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => false,
}));
vi.mock("@/features/scanner/api/use-pi-scan-mode", async () => {
  const { usePiHost } = await import("@/hooks/use-pi-host");
  return {
    usePiScanMode: () => ({ hostMode: usePiHost(), linkedPi: null }),
    useLinkedPiScanTarget: () => {},
  };
});
vi.mock("./use-session-monitor", () => ({ useSessionMonitor: () => ({}) }));
vi.mock("./use-scan-timer", () => ({
  useScanTimer: () => ({
    store: {
      subscribe: () => () => {},
      getSnapshot: () => 0,
      getSinceStartMs: () => 0,
    },
    isActive: false,
  }),
  useScanTimerElapsedMs: () => 0,
}));
vi.mock("./use-serial", () => ({
  useSerial: () => ({
    isConnected: true,
    isReady: mocks.sorterIsReady,
    sendRoute: vi.fn(),
    sendRequest: vi.fn(),
  }),
}));
vi.mock("./use-stations", () => ({
  useStations: () => ({
    sorterLimitReason: null,
    reportStationAttention: mocks.reportStationAttention,
  }),
  useStation: () => ({ station: { id: "station" } }),
}));
vi.mock("./use-station-toast", () => ({ useStationToast: () => mocks.toast }));
vi.mock("../components/bin-correction-dialog", () => ({
  BinCorrectionDialog: () => null,
}));
vi.mock("../lib/route-card-to-bin", () => ({ routeCardToBin: mocks.route }));
vi.mock("@/features/scanner/lib/hand-scan", () => ({
  useHandScanBins: () => [mocks.handScanBins, () => {}],
}));
vi.mock("../lib/ignore-ir-sensors", () => ({
  useIgnoreIrSensors: () => [false],
}));
vi.mock("@/features/sounds/api/use-sound-rule-player", () => ({
  useSoundRulePlayer: () => mocks.sound,
}));
vi.mock("@/features/led-rules/api/use-led-rule-player", () => ({
  useLedRulePlayer: () => mocks.ledRulePlayer,
}));
vi.mock("@/lib/app-stream", () => ({
  useCollectionLocks: () => ({ locks: {}, currentUserId: "user" }),
  useAppStreamSource: () => null,
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pauseForAttention.mockImplementation(() => mocks.pause());
  Object.assign(mocks.selectedSet, {
    scanOnly: true,
    isRepackMode: false,
    skipSaving: false,
  });
  mocks.configs[0].isCatchAll = true;
  mocks.configs[0].lastEmptiedAt = null;
  mocks.configs[0].pickList = null;
  mocks.levels[0].capacity = 1;
  mocks.levels[0].count = 0;
  mocks.countsUpdatedAt = 0;
  mocks.sorterIsReady = true;
  mocks.handScanBins = false;
  mocks.route.mockResolvedValue(true);
  mocks.save.mockResolvedValue({ success: true });
  mocks.saveUnmatched.mockResolvedValue({ success: true });
  mocks.sortOnly.mockResolvedValue({ success: true });
});
afterEach(cleanup);
const card = {
  id: "card",
  name: "Card",
  foilTypes: [],
} as unknown as PlayingCardWithDistance;
function mount() {
  return renderHook(() => useScannedCards(), { wrapper: ScannedCardsProvider });
}

it("reserves capacity before routing can feed the next scan and saves once the route is confirmed", async () => {
  let finishRoute: (routed: boolean) => void = () => {};
  mocks.route.mockImplementation(
    () =>
      new Promise<boolean>((resolve) => {
        finishRoute = resolve;
      }),
  );
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledOnce());
  expect(mocks.save).not.toHaveBeenCalled();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalled());
  expect(mocks.route).toHaveBeenCalledOnce();
  await act(async () => finishRoute(true));
  expect(mocks.save).toHaveBeenCalledOnce();
});

it("never saves a card whose route failed, and frees its bin space", async () => {
  mocks.route.mockResolvedValueOnce(false);
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledOnce());
  await act(async () => {});
  expect(mocks.save).not.toHaveBeenCalled();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
});

it("never saves an unmatched card whose route failed", async () => {
  mocks.route.mockResolvedValueOnce(false);
  const { result } = mount();
  act(() => result.current.addUnmatchedCard());
  await waitFor(() => expect(mocks.route).toHaveBeenCalledOnce());
  await act(async () => {});
  expect(mocks.saveUnmatched).not.toHaveBeenCalled();
});

it("a full destination pauses before routing or persistence", async () => {
  mocks.levels[0].count = 1;
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalledOnce());
  expect(mocks.pauseForAttention).toHaveBeenCalledWith({
    kind: "binLimit",
    binNumbers: [1],
  });
  expect(mocks.route).not.toHaveBeenCalled();
  expect(mocks.save).not.toHaveBeenCalled();
});

it("saves pick progress with the routed card without sending a separate increment", async () => {
  mocks.selectedSet.scanOnly = false;
  mocks.configs[0].isCatchAll = false;
  mocks.configs[0].pickList = {
    mode: "until_found",
    entries: [{ name: card.name, quantity: 2, found: 0 }],
  };
  let finishRoute: (routed: boolean) => void = () => {};
  mocks.route.mockImplementation(
    () => new Promise<boolean>((resolve) => { finishRoute = resolve; }),
  );
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledOnce());
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.recordPick).not.toHaveBeenCalled();
  await act(async () => finishRoute(true));
  expect(mocks.save).toHaveBeenCalledOnce();
  expect(mocks.save.mock.calls[0][0].record.pickListUpdate).toEqual({
    binGuid: "bin", name: card.name, delta: 1,
  });
  expect(mocks.recordPick).not.toHaveBeenCalled();
});

it("sort-only scans record the outcome after routing without saving a collection card", async () => {
  mocks.selectedSet.skipSaving = true;
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.sortOnly).toHaveBeenCalledOnce());
  expect(mocks.route).toHaveBeenCalledOnce();
  expect(mocks.save).not.toHaveBeenCalled();
});

it("retains separate pick accounting for sort-only scans", async () => {
  mocks.selectedSet.scanOnly = false;
  mocks.selectedSet.skipSaving = true;
  mocks.configs[0].isCatchAll = false;
  mocks.configs[0].pickList = {
    mode: "until_found",
    entries: [{ name: card.name, quantity: 2, found: 0 }],
  };
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.sortOnly).toHaveBeenCalledOnce());
  expect(mocks.recordPick).toHaveBeenCalledOnce();
  expect(mocks.recordPick).toHaveBeenCalledWith(
    mocks.queryClient,
    "bin",
    { binGuid: "bin", binNumber: 1, name: card.name, delta: 1 },
    1,
  );
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.sortOnly.mock.calls[0][1]).not.toHaveProperty("pickListUpdate");
});

it("unmatched scans reserve the catch-all before routing and save once the route is confirmed", async () => {
  let finishRoute: (routed: boolean) => void = () => {};
  mocks.route.mockImplementation(
    () =>
      new Promise<boolean>((resolve) => {
        finishRoute = resolve;
      }),
  );
  const { result } = mount();
  act(() => result.current.addUnmatchedCard("image"));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledOnce());
  expect(mocks.saveUnmatched).not.toHaveBeenCalled();
  act(() => result.current.addUnmatchedCard("image"));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalled());
  expect(mocks.route).toHaveBeenCalledOnce();
  await act(async () => finishRoute(true));
  expect(mocks.saveUnmatched).toHaveBeenCalledOnce();
});

it("unmatched sort-only scans reserve the catch-all while skipping persistence", async () => {
  mocks.selectedSet.skipSaving = true;
  const { result } = mount();
  act(() => result.current.addUnmatchedCard("image"));
  await waitFor(() => expect(mocks.route).toHaveBeenCalledOnce());
  expect(mocks.saveUnmatched).not.toHaveBeenCalled();
  expect(mocks.sortOnly).not.toHaveBeenCalled();
  act(() => result.current.addUnmatchedCard("image"));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalledOnce());
  expect(mocks.route).toHaveBeenCalledOnce();
});

it("a database count refresh retains the capacity occupied by sort-only cards", async () => {
  mocks.selectedSet.skipSaving = true;
  const { result, rerender } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.sortOnly).toHaveBeenCalledOnce());
  mocks.countsUpdatedAt = Date.now() + 1000;
  rerender();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalledOnce());
  expect(mocks.route).toHaveBeenCalledOnce();
});

it("emptying a bin releases the capacity occupied by sort-only cards", async () => {
  mocks.selectedSet.skipSaving = true;
  const { result, rerender } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.sortOnly).toHaveBeenCalledOnce());
  mocks.configs[0].lastEmptiedAt = Date.now() + 1;
  rerender();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.sortOnly).toHaveBeenCalledTimes(2));
  expect(mocks.pause).not.toHaveBeenCalled();
});

it("finishing the final repack pauses feeding while routing and saving that card", async () => {
  Object.assign(mocks.selectedSet, {
    scanOnly: false,
    isRepackMode: true,
    repackSlots: [
      {
        id: "slot",
        targetCount: 1,
        rule: {
          id: "rule",
          combinator: "and",
          conditions: [
            { id: "name", field: "name", operator: "equals", value: "Card" },
          ],
        },
      },
    ],
    repackUniqueBy: null,
    repackSiftRules: null,
  });
  mocks.configs[0].isCatchAll = false;
  mocks.levels[0].capacity = 10;
  const { result } = mount();
  await act(async () => {});
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
  expect(mocks.pause).toHaveBeenCalled();
  expect(mocks.pauseForAttention).toHaveBeenCalledWith({
    kind: "packsComplete",
    binNumbers: [1],
  });
  expect(mocks.route).toHaveBeenCalledOnce();
});

it("two captures delivered in one tick reserve capacity before the second plan", async () => {
  const { result } = mount();
  act(() => {
    result.current.addCard(card);
    result.current.addCard(card);
  });
  await waitFor(() => expect(mocks.pause).toHaveBeenCalledOnce());
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
  expect(mocks.route).toHaveBeenCalledOnce();
});

it("a bin whose storage location has room for 5 routes 5 cards then pauses", async () => {
  mocks.levels[0].capacity = 5;
  const { result } = mount();
  for (let index = 0; index < 5; index++) {
    act(() => result.current.addCard(card));
    await waitFor(() => expect(mocks.route).toHaveBeenCalledTimes(index + 1));
  }
  expect(mocks.pauseForAttention).not.toHaveBeenCalled();
  act(() => result.current.addCard(card));
  await waitFor(() =>
    expect(mocks.pauseForAttention).toHaveBeenCalledWith({
      kind: "binLimit",
      binNumbers: [1],
    }),
  );
  expect(mocks.route).toHaveBeenCalledTimes(5);
});

const matchedDetails = {
  lowConfidenceMatch: false,
  diagnostics: {},
} as unknown as MatchedScanDetails;
const reprint = { ...card, id: "reprint" } as PlayingCardWithDistance;

it("routes before the text match, then saves the final card in that bin without routing again", async () => {
  let finishRoute: (routed: boolean) => void = () => {};
  mocks.route.mockImplementation(
    () =>
      new Promise<boolean>((resolve) => {
        finishRoute = resolve;
      }),
  );
  const { result } = mount();
  let earlyRoute = null as EarlyRoutedScan | null;
  act(() => {
    earlyRoute = result.current.routeCardEarly([card, reprint], matchedDetails);
  });
  expect(earlyRoute).not.toBeNull();
  expect(mocks.route).toHaveBeenCalledOnce();
  expect(mocks.save).not.toHaveBeenCalled();
  act(() =>
    result.current.addCard(
      reprint,
      "image",
      [],
      "web",
      matchedDetails,
      undefined,
      earlyRoute!,
    ),
  );
  await act(async () => {});
  expect(mocks.save).not.toHaveBeenCalled();
  await act(async () => finishRoute(true));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
  expect(mocks.route).toHaveBeenCalledOnce();
  const saved = mocks.save.mock.calls[0][0].record;
  expect(saved.scanId).toBe(earlyRoute!.scanId);
  expect(saved.card.id).toBe("reprint");
  expect(saved.binNumber).toBe(1);
});

it("never routes early into a destination that would pause", () => {
  mocks.levels[0].count = 1;
  const { result } = mount();
  let earlyRoute = null as EarlyRoutedScan | null;
  act(() => {
    earlyRoute = result.current.routeCardEarly([card, reprint], matchedDetails);
  });
  expect(earlyRoute).toBeNull();
  expect(mocks.route).not.toHaveBeenCalled();
  expect(mocks.pause).not.toHaveBeenCalled();
});

it("a connected sorter that is not ready pauses instead of saving a card it never routed", async () => {
  mocks.sorterIsReady = false;
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalled());
  expect(mocks.route).not.toHaveBeenCalled();
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.toast.error).toHaveBeenCalledWith(
    "scannedCards.sorterNotReady.title",
    expect.anything(),
  );
});

it("an unmatched card is not saved while a connected sorter is not ready", async () => {
  mocks.sorterIsReady = false;
  const { result } = mount();
  act(() => result.current.addUnmatchedCard("image"));
  await waitFor(() => expect(mocks.pause).toHaveBeenCalled());
  expect(mocks.route).not.toHaveBeenCalled();
  expect(mocks.saveUnmatched).not.toHaveBeenCalled();
});

it("hand-scanning still saves while a connected sorter is not ready", async () => {
  mocks.sorterIsReady = false;
  mocks.handScanBins = true;
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
  expect(mocks.route).not.toHaveBeenCalled();
});

it("holds a mark made while the card is saving and sends it once the save succeeds", async () => {
  mocks.sorterIsReady = false;
  mocks.handScanBins = true;
  mocks.setCondition.mockResolvedValue({ success: true });
  mocks.setFoil.mockResolvedValue({ success: true });
  let finishSave: (result: { success: boolean }) => void = () => {};
  mocks.save.mockImplementation(
    () =>
      new Promise((resolve) => {
        finishSave = resolve;
      }),
  );
  const { result } = mount();
  act(() => result.current.addCard(card));
  await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce());
  const latest = () => result.current.sessionScans.getSnapshot()[0];
  const { scanId } = latest();

  act(() => {
    result.current.markScannedCard(scanId, { condition: "LP" });
    result.current.markScannedCard(scanId, { condition: "MP" });
    result.current.markScannedCard(scanId, { foilType: "Foil" });
  });
  expect(latest()).toMatchObject({
    condition: "MP",
    isFoil: true,
    foilType: "Foil",
  });
  expect(mocks.setCondition).not.toHaveBeenCalled();

  await act(async () => finishSave({ success: true }));
  expect(mocks.setCondition.mock.calls).toEqual([
    [expect.any(String), [scanId], "MP", null],
  ]);
  expect(mocks.setFoil.mock.calls).toEqual([
    [expect.any(String), [scanId], "Foil"],
  ]);
  expect(latest()).toMatchObject({
    saveState: "saved",
    condition: "MP",
    isFoil: true,
  });
  expect(mocks.queryClient.invalidateQueries).toHaveBeenCalledWith({
    queryKey: businessKeys.intakeRoot(),
  });

  mocks.setCondition.mockRejectedValue(new Error("offline"));
  await act(async () =>
    result.current.markScannedCard(scanId, { condition: "DMG" }),
  );
  expect(latest().condition).toBe("MP");
});
