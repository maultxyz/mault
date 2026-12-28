import { LookingForPageContent } from "@/features/looking-for-list/components/looking-for-page-content";
import { PublicLookingForBoard } from "@/features/looking-for-list/components/public-looking-for-board";
import { TradeOfferProvider } from "@/features/trade-offers/components/trade-offer-provider";
import type { LookingForListCard, LookingForManagedCard } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const WAIT = { timeout: 4000 };
const apiGet = vi.fn();
const apiPost = vi.fn();
const apiPut = vi.fn();
const publicGet = vi.fn();
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useTranslation: () => ({
    t: (key: string, values?: { name?: string }) => (values?.name ? `${key} ${values.name}` : key),
    i18n: { language: "en" },
  }),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiGet: (path: string) => apiGet(path),
  apiPost: (path: string, body: unknown) => apiPost(path, body),
  apiPut: (path: string, body: unknown) => apiPut(path, body),
  publicGet: (path: string) => publicGet(path),
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org-1" } }),
}));
vi.mock("@/features/library/components/library-page-header", () => ({
  LibraryPageHeader: ({ actions }: { actions: ReactNode }) => actions,
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/use-price-source", () => ({
  usePriceSource: () => ({ format: (price: number) => `$${price}` }),
}));
vi.mock("@/lib/toast", () => ({ toast }));

function listCard(cardId: string, name: string): LookingForListCard {
  return {
    gameKey: "mtg",
    lang: "en",
    cardId,
    name,
    setCode: "lea",
    setName: "Alpha",
    collectorNumber: "1",
    imageUrl: null,
    largeImageUrl: null,
    rarity: "rare",
  };
}

function managedCard(cardId: string, name: string, mostWantedRank: number | null): LookingForManagedCard {
  return {
    ...listCard(cardId, name),
    position: 1,
    addedAt: "2026-12-20T10:00:00.000Z",
    mostWantedRank,
    marketPrice: 12,
  };
}

function renderWithClient(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{children}</MemoryRouter>
    </QueryClientProvider>,
  );
}

const pageOf = <Card,>(items: Card[]) => ({
  success: true,
  data: { items, total: items.length, page: 1, pageSize: 50 },
});

describe("looking for page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiPost.mockResolvedValue({ success: true, data: { totalCount: 2 } });
    apiPut.mockResolvedValue({ success: true, data: { totalCount: 3 } });
  });

  const serve = (mostWanted: LookingForManagedCard[], canEdit = true) =>
    apiGet.mockImplementation((path: string) =>
      Promise.resolve(
        path.includes("/overview")
          ? {
              success: true,
              data: { canEdit, mostWanted, games: [{ key: "mtg", name: "Magic", count: 1 }] },
            }
          : pageOf([managedCard("bolt", "Lightning Bolt", null)]),
      ),
    );

  it("reorders the most wanted cards and stars a card from the list", async () => {
    serve([managedCard("lotus", "Black Lotus", 1), managedCard("ruby", "Mox Ruby", 2)]);
    renderWithClient(<LookingForPageContent />);
    fireEvent.click(
      await screen.findByRole("button", { name: "lookingFor.manage.moveLater Black Lotus" }, WAIT),
    );
    await waitFor(() => expect(apiPut).toHaveBeenCalledTimes(1), WAIT);
    expect(apiPut.mock.calls[0][1].cards.map((card: { cardId: string }) => card.cardId)).toEqual([
      "ruby",
      "lotus",
    ]);
    fireEvent.click(
      await screen.findByRole("button", { name: "lookingFor.manage.markMostWanted Lightning Bolt" }, WAIT),
    );
    await waitFor(() => expect(apiPut).toHaveBeenCalledTimes(2), WAIT);
    expect(apiPut.mock.calls[1][1].cards).toHaveLength(3);
  });

  it("refuses an eleventh most wanted card", async () => {
    serve(Array.from({ length: 10 }, (_, index) => managedCard(`c${index}`, `Card ${index}`, index + 1)));
    renderWithClient(<LookingForPageContent />);
    fireEvent.click(
      await screen.findByRole("button", { name: "lookingFor.manage.markMostWanted Lightning Bolt" }, WAIT),
    );
    expect(toast.warning).toHaveBeenCalled();
    expect(apiPut).not.toHaveBeenCalled();
  });

  it("undoing a removal sends the card back with its place", async () => {
    serve([managedCard("lotus", "Black Lotus", 1)]);
    renderWithClient(<LookingForPageContent />);
    fireEvent.click(
      await screen.findByRole("button", { name: "lookingFor.manage.removeCard Lightning Bolt" }, WAIT),
    );
    await waitFor(() => expect(toast.success).toHaveBeenCalled(), WAIT);
    toast.success.mock.calls[0][1].action.onClick();
    await waitFor(() => expect(apiPost).toHaveBeenCalledTimes(2), WAIT);
    expect(apiPost.mock.calls[1][1].cards[0]).toMatchObject({ cardId: "bolt", position: 1 });
  });

  it("gives members no way to change the list", async () => {
    serve([managedCard("lotus", "Black Lotus", 1)], false);
    renderWithClient(<LookingForPageContent />);
    expect(await screen.findByText("Lightning Bolt", undefined, WAIT)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /markMostWanted|removeCard|moveLater|addCards/ })).toBeNull();
  });
});

describe("public looking for board", () => {
  const overview = {
    usesFullList: true,
    mostWanted: [listCard("lotus", "Black Lotus")],
    games: [{ key: "mtg", name: "Magic", count: 1 }],
  };
  const source = { path: "watch/trade-offers/looking-for", params: { token: "t" } };

  beforeEach(() => {
    vi.clearAllMocks();
    publicGet.mockResolvedValue(pageOf([listCard("bolt", "Lightning Bolt")]));
  });

  it("shows the most wanted cards, then a table that searches on the server", async () => {
    renderWithClient(<PublicLookingForBoard source={source} overview={overview} />);
    expect(screen.getByText("Black Lotus")).toBeTruthy();
    const table = await screen.findByRole("table", undefined, WAIT);
    expect(within(table).getByText("Lightning Bolt")).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("lookingFor.list.searchPlaceholder"), {
      target: { value: "bolt" },
    });
    await waitFor(
      () => expect(publicGet.mock.calls.some(([path]) => path.includes("search=bolt"))).toBe(true),
      WAIT,
    );
    expect(screen.queryByRole("button", { name: /offerThis/ })).toBeNull();
  });

  it("adds and removes a card from the offer on a trade link", async () => {
    renderWithClient(
      <TradeOfferProvider isActive draftLinkToken={null} onOpenComposer={() => {}}>
        <PublicLookingForBoard source={source} overview={overview} />
      </TradeOfferProvider>,
    );
    const toggle = screen.getByRole("button", { name: "lookingFor.offerThis: Black Lotus" });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
  });
});
