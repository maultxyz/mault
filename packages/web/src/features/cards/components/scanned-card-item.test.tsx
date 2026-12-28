import { billingQueryOptions } from "@/features/billing/api/billing";
import { CardSearchResultTile } from "@/features/cards/components/card-search-result-tile";
import { ScannedCardItem } from "@/features/cards/components/scanned-card-item";
import { ScannedCardTable } from "@/features/cards/components/scanned-card-table";
import type { PlayingCardWithDistance } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

const priceOf = vi.fn((..._args: unknown[]) => 12);
const priceAtScanOf = vi.fn((..._args: unknown[]) => 10);
vi.mock("react-i18next", async (importOriginal) => ({ ...(await importOriginal<object>()), useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/hooks/use-price-source", () => ({
  usePriceSource: () => ({ source: "tcgplayer", priceOf, priceAtScanOf, format: (price: number) => `$${price}` }),
}));

vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org" } }) }));
vi.mock("@/features/business/api/use-offers-phone-pricing", () => ({ useOffersPhonePricing: () => false }));
vi.mock("@/features/business/api/use-list-sell-prices", () => ({
  useListSellPrices: () => ({ showsSellPrices: false, sellPriceOf: () => null }),
}));
vi.mock("@/hooks/use-rarity-game-key", () => ({ useRarityGameKey: () => "pokemon" }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

function renderWithBilling(children: ReactNode, billing: { showsMatchConfidence?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(billingQueryOptions("org").queryKey, billing as never);
  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

it("prices a stamped copy by its stamp, now and at the scan", () => {
  const card = { id: "1", name: "Pikachu", set: "base1", collectorNumber: "58", rarity: "common", image: {}, distance: 0, confidence: 1 } as unknown as PlayingCardWithDistance;
  renderWithBilling(<ScannedCardItem card={card} onOpen={() => {}} foilType="holo" isFoil stamp="1st-edition" />);
  const finish = { isFoil: true, foilType: "holo", stamp: "1st-edition" };
  expect(priceOf).toHaveBeenCalledWith(card, finish, undefined);
  expect(priceAtScanOf).toHaveBeenCalledWith(card, finish, undefined);
});

it.each([
  [undefined, 3],
  [true, 3],
  [false, 0],
])("shows match percentages unless the app setting is off (%s)", (showsMatchConfidence, shownCount) => {
  const card = { id: "1", name: "Pikachu", set: "base1", collectorNumber: "58", rarity: "common", image: {}, distance: 0.58, confidence: 0.42 } as unknown as PlayingCardWithDistance;
  renderWithBilling(
    <>
      <ScannedCardItem card={card} onOpen={() => {}} lowConfidenceMatch />
      <CardSearchResultTile card={card} />
      <ScannedCardTable rows={[{ scanId: "a", card, lowConfidenceMatch: true } as never]} />
    </>,
    { showsMatchConfidence },
  );
  expect(screen.queryAllByText(/42\s?%/)).toHaveLength(shownCount);
  expect(screen.queryAllByText("scannedCardTable.match")).toHaveLength(shownCount > 0 ? 1 : 0);
  expect(screen.getAllByLabelText(/lowConfidence/i).length).toBeGreaterThan(0);
});
