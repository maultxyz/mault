import { TradeOfferConflictNotices } from "@/features/trade-offers/components/trade-offer-conflict-notices";
import { UnavailableTradeOffersHost } from "@/features/trade-offers/components/unavailable-trade-offers-host";
import { UnavailableTradeOffersNotice } from "@/features/trade-offers/components/unavailable-trade-offers-notice";
import type { TradeOffer } from "@magic-vault/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({ offers: [] as unknown[], decline: vi.fn(), isFlagOn: true }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string, values?: { count?: number }) => `${key} ${values?.count ?? ""}`.trim() }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => mocks.isFlagOn }));
vi.mock("@/features/trade-offers/api/trade-offers", () => ({
  useTradeOffers: () => ({ data: mocks.offers }),
  usePendingTradeOffers: () => mocks.offers,
  useDeclineUnavailableTradeOffers: () => ({ mutate: mocks.decline, isPending: false }),
}));

const offer = (guid: string, guestName: string, unavailable: string[] = []) =>
  ({
    guid,
    guestName,
    status: "pending",
    wanted: [{ scanId: "card-1" }],
    unavailableWantedScanIds: unavailable,
  }) as unknown as TradeOffer;

beforeEach(() => {
  mocks.isFlagOn = true;
  mocks.decline.mockReset();
  mocks.offers = [offer("a", "Alex", ["card-1"]), offer("b", "Blair", ["card-1"]), offer("c", "Casey")];
});

test("reviewing from the notice lists only blocked offers and declines them together", async () => {
  mocks.decline.mockImplementation((_guids: string[], options: { onSuccess: () => void }) => options.onSuccess());
  render(
    <MemoryRouter>
      <UnavailableTradeOffersNotice offers={mocks.offers as TradeOffer[]} />
      <UnavailableTradeOffersHost />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "tradeOffers.conflicts.review" }));
  expect(await screen.findByRole("link", { name: /Alex/ })).toBeTruthy();
  expect(screen.getByRole("link", { name: /Blair/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Casey/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "tradeOffers.conflicts.decline 2" }));
  expect(mocks.decline.mock.calls[0][0]).toEqual(["a", "b"]);
  await waitFor(() => expect(screen.queryByRole("link", { name: /Alex/ })).toBeNull());
});

test("no notice shows while every offer can go through", () => {
  const { container } = render(<UnavailableTradeOffersNotice offers={[offer("c", "Casey")]} />);
  expect(container.innerHTML).toBe("");
});

test("an offer names the others wanting its cards, and nothing with the flag off", () => {
  const notices = (
    <MemoryRouter>
      <TradeOfferConflictNotices offer={mocks.offers[0] as TradeOffer} canCounter />
    </MemoryRouter>
  );
  const { rerender, container } = render(notices);
  expect(screen.getByText("tradeOffers.conflicts.wantedByOthers 2")).toBeTruthy();
  expect(screen.getByText("tradeOffers.conflicts.cardsUnavailable 1")).toBeTruthy();
  expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Blair", "Casey"]);
  mocks.isFlagOn = false;
  rerender(
    <MemoryRouter>
      <TradeOfferConflictNotices offer={mocks.offers[0] as TradeOffer} canCounter />
    </MemoryRouter>,
  );
  expect(container.querySelector("a")).toBeNull();
});
