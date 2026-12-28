import { useExportListingPrompt } from "@/features/cards/api/use-export-listing-prompt";
import { ExportListingDialog } from "@/features/cards/components/export-listing-dialog";
import type { RunCardExport } from "@/lib/interfaces/cards";
import { allExportAdapters } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ canList: true, featureFlags: { exportListingChoice: true } as Record<string, boolean> }));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) => (values?.marketplace ? `${key} ${values.marketplace}` : key),
  }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/billing/api/use-billing", () => ({ useBilling: () => ({ billing: { featureFlags: state.featureFlags } }) }));
vi.mock("@/features/business/api/business", () => ({ businessKeys: { root: () => ["business"] } }));
vi.mock("@/features/business/api/use-marketplace-listings-enabled", () => ({ useMarketplaceListingsEnabled: () => state.canList }));
vi.mock("@/features/collections/api/collection-cards", () => ({ collectionCardsKeys: { root: () => ["collection-cards"] } }));
vi.mock("@/features/storage/api/storage-locations", () => ({ storageLocationKeys: { root: () => ["storage-locations"] } }));

function ExportButtons({ runExport }: { runExport: RunCardExport }) {
  const prompt = useExportListingPrompt(runExport, 3);
  return (
    <>
      {allExportAdapters.map((adapter) => (
        <button key={adapter.key} type="button" onClick={() => prompt.startExport(adapter)}>
          {adapter.key}
        </button>
      ))}
      <ExportListingDialog {...prompt.dialog} drawerOnMobile={false} />
    </>
  );
}

function renderExport() {
  const runExport = vi.fn<RunCardExport>(async () => undefined);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ExportButtons runExport={runExport} />
    </QueryClientProvider>,
  );
  return runExport;
}

describe("ExportListingDialog", () => {
  beforeEach(() => {
    state.canList = true;
    state.featureFlags = { exportListingChoice: true };
  });

  it.each([
    ["moxfield", "exportListing.yes TCGplayer", "tcgplayer"],
    ["moxfield", "exportListing.yes Cardmarket", "cardmarket"],
    ["powertools-cardmarket", "exportListing.yes Cardmarket", "cardmarket"],
    ["tcgplayer", "exportListing.no", null],
  ])("asks on a %s export and passes on %s", async (format, button, listedOn) => {
    const runExport = renderExport();
    fireEvent.click(screen.getByRole("button", { name: format }));
    expect(await screen.findByText("exportListing.title")).toBeInTheDocument();
    expect(runExport).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: button }));
    await waitFor(() => expect(runExport).toHaveBeenCalledTimes(1));
    expect(runExport.mock.calls[0]?.[0].key).toBe(format);
    expect(runExport.mock.calls[0]?.[1]).toBe(listedOn);
  });

  it("exports nothing when closed", async () => {
    const runExport = renderExport();
    fireEvent.click(screen.getByRole("button", { name: "tcgplayer" }));
    fireEvent.keyDown(await screen.findByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(runExport).not.toHaveBeenCalled();
  });

  it("exports without asking for accounts without Buy and sell", () => {
    state.canList = false;
    const runExport = renderExport();
    fireEvent.click(screen.getByRole("button", { name: "tcgplayer" }));
    expect(runExport).toHaveBeenCalledTimes(1);
    expect(runExport.mock.calls[0]?.[1]).toBeUndefined();
    expect(screen.queryByText("exportListing.title")).not.toBeInTheDocument();
  });

  it("exports without asking while the flag is off", () => {
    state.featureFlags = {};
    const runExport = renderExport();
    fireEvent.click(screen.getByRole("button", { name: "tcgplayer" }));
    expect(runExport.mock.calls[0]?.[1]).toBeUndefined();
  });
});
