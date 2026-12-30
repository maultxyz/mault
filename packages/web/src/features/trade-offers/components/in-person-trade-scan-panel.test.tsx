import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Collection } from "@magic-vault/shared";
import { InPersonTradeScanPanel } from "./in-person-trade-scan-panel";

const mocks = vi.hoisted(() => ({
  findCopies: vi.fn(),
  scan: Promise.resolve(),
  outcome: { card: { id: "card", name: "Sol Ring", set: "cmm" }, matched: null as unknown },
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: undefined }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org" } }) }));
vi.mock("@/features/companies/api/org-settings", () => ({ orgSettingsQueryOptions: () => ({}) }));
vi.mock("@/features/trade-offers/api/in-person-trades", () => ({ findInPersonTradeGivenCopies: mocks.findCopies }));
vi.mock("@/features/storage/api/use-card-scan-queue", () => ({
  useCardScanQueue: ({
    captureContext,
    onIdentified,
  }: {
    captureContext: () => unknown;
    onIdentified: (outcome: unknown, isCurrent: () => boolean, context: unknown) => Promise<void>;
  }) => ({
    isScanning: false,
    canQueueCard: true,
    scanVideoFrame: () => (mocks.scan = onIdentified(mocks.outcome, () => true, captureContext())),
    scanSettledCard: () => {},
  }),
}));
vi.mock("@/features/storage/components/card-scan-camera", () => ({
  CardScanCamera: ({ onScan }: { onScan: (video: unknown, canvas: unknown) => void }) => (
    <button type="button" onClick={() => onScan(null, null)}>
      scan
    </button>
  ),
}));

const copy = (scanId: string, isFoil = false) => ({
  scanId,
  cardName: "Sol Ring",
  setName: "Commander Masters",
  collectorNumber: "1",
  collectionName: "Binder",
  imageUrl: null,
  isFoil,
  condition: "NM",
  isSamePrinting: true,
  copyCount: 1,
});

function renderPanel() {
  const handlers = {
    onAddGiven: vi.fn(() => true),
    onUndoGiven: vi.fn(),
    onAddReceived: vi.fn(() => true),
    onUndoReceived: vi.fn(),
    onClose: vi.fn(),
  };
  const collection = { guid: "collection", lang: "en", game: { key: "mtg", foilTypes: [] } } as unknown as Collection;
  render(<InPersonTradeScanPanel collection={collection} givenScanIds={["given"]} receivedCount={0} {...handlers} />);
  return handlers;
}

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it("gives the only kind of owned copy straight away and can undo it", async () => {
  mocks.findCopies.mockResolvedValue([copy("a")]);
  const handlers = renderPanel();
  fireEvent.click(screen.getByText("scan"));
  await waitFor(() => expect(handlers.onAddGiven).toHaveBeenCalledWith(expect.objectContaining({ scanId: "a" })));
  expect(mocks.findCopies).toHaveBeenCalledWith(expect.objectContaining({ excludedScanIds: ["given"] }));
  fireEvent.click(await screen.findByText("tradeOffers.inPerson.scanUndo"));
  expect(handlers.onUndoGiven).toHaveBeenCalledWith("a");
});

it("asks which copy is given when they differ", async () => {
  mocks.findCopies.mockResolvedValue([copy("a"), copy("b", true)]);
  const handlers = renderPanel();
  fireEvent.click(screen.getByText("scan"));
  const choices = await screen.findAllByRole("button", { name: /Sol Ring/ });
  expect(handlers.onAddGiven).not.toHaveBeenCalled();
  fireEvent.click(choices[1]);
  expect(handlers.onAddGiven).toHaveBeenCalledWith(expect.objectContaining({ scanId: "b" }));
});

it("adds scans to the received side without looking at the inventory", async () => {
  const handlers = renderPanel();
  fireEvent.click(screen.getByText("tradeOffers.inPerson.getTitle"));
  fireEvent.click(screen.getByText("scan"));
  await waitFor(() => expect(handlers.onAddReceived).toHaveBeenCalledOnce());
  expect(mocks.findCopies).not.toHaveBeenCalled();
});

it("holds back the next card until a copy is chosen or the choice is cancelled", async () => {
  mocks.findCopies.mockResolvedValue([copy("a"), copy("b", true)]);
  const handlers = renderPanel();
  fireEvent.click(screen.getByText("scan"));
  const cancel = await screen.findByText("actions.cancel");
  const isFinished = vi.fn();
  void mocks.scan.then(isFinished);
  await Promise.resolve();
  expect(isFinished).not.toHaveBeenCalled();
  fireEvent.click(cancel);
  await waitFor(() => expect(isFinished).toHaveBeenCalled());
  expect(handlers.onAddGiven).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /Sol Ring/ })).toBeNull();
});
