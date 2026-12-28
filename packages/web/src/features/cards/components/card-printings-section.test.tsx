import { CardPrintingsSection } from "@/features/cards/components/card-printings-section";
import type { CardPrintingsPage, PlayingCard } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider, infiniteQueryOptions } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const printing = (id: string, set: string, price: number): PlayingCard =>
  ({
    id,
    name: "Lightning Bolt",
    set,
    setName: `${set.toUpperCase()} set`,
    collectorNumber: id,
    rarity: "common",
    image: { small: `${id}-small.jpg`, normal: `${id}-normal.jpg` },
    price,
  }) as unknown as PlayingCard;

const PRINTINGS = [printing("1", "lea", 400), printing("2", "m10", 1.5), printing("3", "2x2", 2)];

vi.mock("react-i18next", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-i18next")>()),
  useTranslation: () => ({
    t: (key: string, options?: { set?: string }) => (options?.set ? `${key}:${options.set}` : key),
  }),
}));

vi.mock("@/hooks/use-price-source", () => ({
  usePriceSource: () => ({
    priceOf: (card: { price: number }) => card.price,
    format: (value: number) => `$${value.toFixed(2)}`,
  }),
}));

Object.defineProperty(window, "matchMedia", {
  configurable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
  }),
});

vi.mock("@/components/card-image", () => ({
  CardImage: ({ src, alt }: { src?: string; alt: string }) => <img src={src} alt={alt} />,
}));

vi.mock("@/features/search/api/global-search", () => ({
  cardPrintingsQueryOptions: () =>
    infiniteQueryOptions({
      queryKey: ["printings-test"],
      queryFn: (): CardPrintingsPage => ({ cards: PRINTINGS, totalCount: 3, nextOffset: null }),
      initialPageParam: 0,
      getNextPageParam: () => undefined,
    }),
}));

function renderSection(onSelectPrinting: (printing: PlayingCard) => void) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CardPrintingsSection
        card={PRINTINGS[1]}
        game={{ gameKey: "mtg", gameName: "Magic", lang: "en", collectionGuid: "collection" }}
        purpose="changeCopy"
        onSelectPrinting={onSelectPrinting}
      />
    </QueryClientProvider>,
  );
}

describe("CardPrintingsSection", () => {
  it("lists the current printing first without a select button and prices every row", async () => {
    renderSection(vi.fn());
    const rows = await screen.findAllByRole("row");
    expect(rows.map((row) => row.textContent)).toEqual([
      "cardPrintings.columns.printingcardPrintings.columns.price",
      "M10 setM10",
      expect.stringContaining("#2"),
      "LEA setLEA",
      expect.stringContaining("#1"),
      "2X2 set2X2",
      expect.stringContaining("#3"),
    ]);
    expect(rows[2].getAttribute("aria-current")).toBe("true");
    expect(rows[2].querySelector("button")).toBeNull();
    expect(screen.getAllByText("$400.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$1.50").length).toBeGreaterThan(0);
  });

  it("prices every finish a printing comes in instead of the copy's finish", async () => {
    renderSection(vi.fn());
    const rows = await screen.findAllByRole("row");
    const currentRow = rows[2];
    expect(currentRow.textContent).toContain("cardPrintings.nonFoil");
    expect(currentRow.textContent).toContain("Traditional");
  });

  it("changes the copy to the printing whose row is selected", async () => {
    const onSelectPrinting = vi.fn();
    renderSection(onSelectPrinting);
    fireEvent.click(await screen.findByRole("button", { name: /^cardPrintings\.select:LEA set, / }));
    expect(onSelectPrinting).toHaveBeenCalledWith(PRINTINGS[0]);
  });
});
