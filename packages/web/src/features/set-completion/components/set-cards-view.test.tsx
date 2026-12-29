import { TooltipProvider } from "@/components/ui/tooltip";
import { SetCardsView } from "@/features/set-completion/components/set-cards-view";
import type { CatalogCardDetailsProps } from "@/lib/interfaces/search";
import {
  COLLECTION_CARDS_PAGE_SIZE,
  filterSetCards,
  setCardStats,
  type Game,
  type SetCardOwnership,
  type SetCardSort,
  type SetCompletionCard,
} from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";

const apiGet = vi.hoisted(() => vi.fn());
const viewport = vi.hoisted(() => ({ isMobile: false, cardDetailMode: "drawer" }));

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));
vi.mock("@/lib/api/client", () => ({ apiGet }));
vi.mock("@/features/calibration/api/use-module-count", () => ({ useModuleCount: () => 3 }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => viewport.isMobile }));
vi.mock("@/hooks/use-card-detail-view-mode", () => ({ useCardDetailViewMode: () => [viewport.cardDetailMode, () => {}] }));
vi.mock("@/features/search/components/catalog-card-details", () => ({
  CatalogCardDetails: ({ selectedCardId, renderTopBar }: CatalogCardDetailsProps) => (
    <div>
      {renderTopBar({ title: "", hasCard: true, isTitleScrolledPast: false, topBarTitle: null })}
      <p>details of {selectedCardId}</p>
    </div>
  ),
}));
vi.mock("@/hooks/use-price-source", () => ({ usePriceSource: () => ({ source: "tcgplayer", format: (price: number) => `$${price}` }) }));
vi.mock("@/features/business/api/use-marketplace-listings-enabled", () => ({
  useMarketplaceListingsEnabled: () => false,
  useReleasedMarketplaces: () => [],
}));

function card(name: string, rarity: string, copies: number): SetCompletionCard {
  return { cardId: name, name, collectorNumber: name, rarity, imageSmall: null, marketPrice: 2, copies, places: [] };
}

let cards: SetCompletionCard[] = [];
const smallSet = [card("Owned common", "common", 1), card("Missing common", "common", 0), card("Missing rare", "rare", 0)];

function requestedFilters(path: string) {
  return JSON.parse(new URL(path, "http://localhost").searchParams.get("filters") ?? "null");
}

beforeEach(() => {
  localStorage.clear();
  viewport.isMobile = false;
  viewport.cardDetailMode = "drawer";
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  cards = smallSet;
  apiGet.mockReset();
  apiGet.mockImplementation((path: string) => {
    const params = new URL(path, "http://localhost").searchParams;
    const [page, pageSize] = [Number(params.get("page")), Number(params.get("limit"))];
    const rarities: string[] | undefined = requestedFilters(path)?.rarities;
    const matching = filterSetCards(
      cards,
      {
        search: params.get("search") ?? "",
        ownership: params.get("ownership") as SetCardOwnership,
        sort: params.get("sort") as SetCardSort,
      },
      1,
      rarities && cards.filter(({ rarity }) => rarities.includes(rarity)).map(({ cardId }) => cardId),
    );
    return Promise.resolve({
      success: true,
      data: {
        code: "tst",
        name: "Test",
        playsetSize: 4,
        stats: setCardStats(cards),
        items: matching.slice((page - 1) * pageSize, page * pageSize),
        total: matching.length,
        page,
        pageSize,
        facets: {
          rarities: [
            { key: "common", count: 2 },
            { key: "rare", count: 1 },
          ],
          colors: [],
          foilTypes: [],
          conditions: [{ key: "NM", count: 1 }],
          languages: [],
          foilCount: 0,
          nonFoilCount: 1,
        },
      },
    });
  });
});

function renderSet() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <MemoryRouter>
          <SetCardsView scope="guid" setCode="tst" showsCollectionPlaces={false} game={{ key: "mtg", fieldDefinitions: [] } as unknown as Game} />
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

async function expectMissingCommonsOnly() {
  fireEvent.click(await screen.findByRole("radio", { name: "setCompletion.ownership.missing" }));
  await waitFor(() => expect(screen.queryByRole("link", { name: /Owned common/, hidden: true })).toBeNull());
  fireEvent.click(screen.getByRole("checkbox", { name: /^Common/ }));
  await waitFor(() => expect(screen.queryByRole("link", { name: /Missing rare.*ownership.missing/, hidden: true })).toBeNull());
  expect(screen.getByRole("link", { name: /Missing common.*ownership.missing/, hidden: true })).toBeTruthy();
  expect(requestedFilters(apiGet.mock.lastCall?.[0]).rarities).toEqual(["common"]);
}

async function expectAllCardsAfterClicking(buttonName: string) {
  fireEvent.click(screen.getByRole("button", { name: buttonName }));
  await waitFor(() => expect(screen.getByRole("link", { name: /Missing rare.*ownership.missing/, hidden: true })).toBeTruthy());
  expect(screen.getByRole("link", { name: /Owned common/, hidden: true })).toBeTruthy();
}

test("desktop filters sit in the collection page's sidebar", async () => {
  renderSet();
  expect(await screen.findByRole("complementary", { name: "publicBrowse.filtersHeading" })).toBeTruthy();
  await expectMissingCommonsOnly();
  expect(screen.getByRole("list", { name: "cardFilters.applied" })).toBeTruthy();
  await expectAllCardsAfterClicking("cardToolbar.clearSearchAndFilters");

  fireEvent.click(screen.getByRole("button", { name: "publicBrowse.filtersHeading" }));
  expect(screen.queryByRole("complementary")).toBeNull();
});

test("phone filters open from the filter button", async () => {
  viewport.isMobile = true;
  renderSet();
  fireEvent.click(await screen.findByRole("button", { name: "publicBrowse.filtersHeading" }));
  await expectMissingCommonsOnly();
  await expectAllCardsAfterClicking("cardFilterPopover.resetFilters");
});

test.each([
  ["drawer", false],
  ["modal", false],
  ["page", true],
])("a missing card opens over the set (%s mode, phone: %s)", async (cardDetailMode, isMobile) => {
  viewport.isMobile = isMobile;
  viewport.cardDetailMode = cardDetailMode;
  renderSet();
  fireEvent.click(await screen.findByRole("link", { name: /Missing rare.*ownership.missing/ }));
  expect(await screen.findByRole("dialog", { name: "Missing rare" })).toBeTruthy();
  expect(screen.getByText("details of Missing rare")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "cardDetailPanel.backToList" }));
  await waitFor(() => expect(screen.queryByText("details of Missing rare")).toBeNull());
});

test("a card links to its own page when card details open as a page", async () => {
  viewport.cardDetailMode = "page";
  renderSet();
  const link = await screen.findByRole("link", { name: /Missing rare.*ownership.missing/ });
  expect(link.getAttribute("href")).toBe("/app/search/cards/mtg/Missing%20rare");
});

test("a rarity in the stats shows its missing cards and drops other filters", async () => {
  renderSet();
  fireEvent.change(await screen.findByRole("searchbox", { name: "setCompletion.searchCards" }), {
    target: { value: "nothing" },
  });
  expect(screen.queryByRole("button", { name: /^Rare.*setCompletion.stats.showMissing/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "setCompletion.stats.details" }));
  fireEvent.click(screen.getByRole("button", { name: /^Rare.*setCompletion.stats.showMissing/ }));
  await waitFor(() => expect(requestedFilters(apiGet.mock.lastCall?.[0])?.rarities).toEqual(["rare"]));
  await waitFor(() => expect(screen.queryByRole("link", { name: /Owned common/ })).toBeNull());
  expect(screen.getAllByRole("link", { name: /Missing rare.*ownership.missing/ }).length).toBeGreaterThan(0);
});

test("a big set loads one page at a time from both paginations, and filtering goes back to the first page", async () => {
  Element.prototype.scrollIntoView = vi.fn();
  cards = Array.from({ length: COLLECTION_CARDS_PAGE_SIZE + 1 }, (_, index) =>
    card(`Card ${String(index + 1).padStart(3, "0")}`, "common", 1),
  );
  renderSet();
  expect(await screen.findByRole("link", { name: /Card 001/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Card 051/ })).toBeNull();
  const nextButtons = screen.getAllByRole("button", { name: "pagination.next" });
  expect(nextButtons).toHaveLength(2);

  fireEvent.click(nextButtons[0]);
  expect(await screen.findByRole("link", { name: /Card 051/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Card 001/ })).toBeNull();

  fireEvent.click(screen.getByRole("checkbox", { name: /^Common/ }));
  expect(await screen.findByRole("link", { name: /Card 001/ })).toBeTruthy();
});
