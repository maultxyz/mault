import { UnmatchedExportCardsHost } from "@/components/unmatched-export-cards-host";
import { warnAboutUnmatchedExportCards } from "@/features/cards/api/use-unmatched-export-cards-warning";
import { downloadCollectionCsv } from "@/features/cards/lib/export";
import { apiPost, apiPostBlob } from "@/lib/api/client";
import { downloadBlob } from "@/lib/download";
import { allExportAdapters, type UnmatchedExportCard } from "@magic-vault/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values?.count === undefined ? key : `${key} ${values.count} ${values.source}`,
  }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/lib/download", () => ({ downloadBlob: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiPost: vi.fn(), apiPostBlob: vi.fn() }));

const adapterOf = (key: string) => allExportAdapters.find((adapter) => adapter.key === key)!;
const rat: UnmatchedExportCard = {
  name: "Rat",
  setName: "Wilds of Eldraine",
  number: "7",
  condition: "Near Mint",
  finish: "Foil",
  language: "English",
  quantity: 2,
};

describe("UnmatchedExportCardsHost", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ["tcgplayer", "TCGplayer"],
    ["powertools-cardmarket", "Cardmarket"],
    ["cardkingdom", "Card Kingdom"],
  ])("lists the unmatched cards of a %s export and continues once closed", async (format, source) => {
    render(<UnmatchedExportCardsHost />);
    const onFinished = vi.fn();
    void warnAboutUnmatchedExportCards(adapterOf(format), [rat], "My Foils").then(onFinished);
    expect(await screen.findByText(`unmatchedExportCards.title 2 ${source}`)).toBeInTheDocument();
    expect(screen.getByText("Rat")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "unmatchedExportCards.downloadList" }));
    expect(vi.mocked(downloadBlob).mock.calls[0]?.[1]).toMatch(/unmatched-cards-.*-my-foils\.csv$/);
    expect(onFinished).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "unmatchedExportCards.done" }));
    await waitFor(() => expect(onFinished).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows nothing when every card matched", async () => {
    render(<UnmatchedExportCardsHost />);
    await warnAboutUnmatchedExportCards(adapterOf("tcgplayer"), [], "My Foils");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("downloads the CSV with and without unmatched cards", async () => {
    vi.mocked(apiPost).mockResolvedValue({ success: true, data: { csv: "a,b", unmatchedCards: [rat] } });
    vi.mocked(apiPostBlob).mockResolvedValue(new Blob(["a,b"]));
    const request = { scanIds: ["1"], combineDuplicates: true };
    const adapter = adapterOf("tcgplayer");
    expect(await downloadCollectionCsv("guid", adapter, "Foils", { ...request, includesUnmatchedCards: true })).toEqual([rat]);
    expect(await downloadCollectionCsv("guid", adapter, "Foils", { ...request, includesUnmatchedCards: false })).toEqual([]);
    expect(downloadBlob).toHaveBeenCalledTimes(2);
  });
});
