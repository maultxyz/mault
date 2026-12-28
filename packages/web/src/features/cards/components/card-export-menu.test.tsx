import { CardExportMenu } from "@/features/cards/components/card-export-menu";
import type { RunCardExport } from "@/lib/interfaces/cards";
import { allExportAdapters, type BinRuleGroup } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  billing: {} as Record<string, unknown>,
  hasRules: true,
  startZip: vi.fn(async () => undefined),
  findMatching: vi.fn(async () => ["b"] as string[]),
  toastError: vi.fn(),
}));

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/lib/toast", () => ({ toast: { error: state.toastError } }));
vi.mock("@/features/billing/api/use-billing", () => ({ useBilling: () => ({ billing: state.billing }) }));
vi.mock("@/features/cards/api/scan-photo-zips", () => ({ startScanPhotoZip: state.startZip }));
vi.mock("@/features/cards/api/cards-matching-rules", () => ({ findCardsMatchingRules: state.findMatching }));
vi.mock("@/features/business/api/business", () => ({ businessKeys: { root: () => ["business"] } }));
vi.mock("@/features/business/api/use-marketplace-listings-enabled", () => ({ useMarketplaceListingsEnabled: () => false }));
vi.mock("@/features/collections/api/collection-cards", () => ({ collectionCardsKeys: { root: () => ["cards"] } }));
vi.mock("@/features/storage/api/storage-locations", () => ({ storageLocationKeys: { root: () => ["storage"] } }));
vi.mock("@/features/storage/api/use-move-rule-scope", () => ({
  useMoveRuleScope: () => (state.hasRules ? { fieldDefinitions: [], cardLanguage: "en" } : null),
}));
vi.mock("@/features/storage/api/use-move-rules-sample", () => ({
  useMoveRulesSample: () => ({ cards: [], isLoading: false, isError: false }),
}));
vi.mock("@/features/bins/api/use-uses-rule-logic-builder", () => ({ useUsesRuleLogicBuilder: () => true }));
vi.mock("@/features/bins/api/rule-field-scope", () => ({
  RuleFieldScopeProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/bins/components/rule-conditions-editor", () => ({
  RuleConditionsEditor: ({ group, onChange }: { group: BinRuleGroup; onChange: (group: BinRuleGroup) => void }) => (
    <button
      type="button"
      onClick={() =>
        onChange({ ...group, conditions: [{ id: "c", field: "rarity", operator: "equals", value: "rare" }] })
      }
    >
      fill conditions
    </button>
  ),
}));

const csv = allExportAdapters.find((adapter) => adapter.key === "csv")!;
const zipFlags = { scanPhotoZips: true, queuedOperations: true, backgroundBulkActions: true };

function renderMenu() {
  const onExportCsv = vi.fn<RunCardExport>(async () => undefined);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CardExportMenu
        adapters={[csv]}
        cardCount={2}
        exportName="Box"
        sourceCollectionGuids={["collection"]}
        loadScanIds={async () => ["a", "b"]}
        isExporting={false}
        label="Export"
        exportingLabel="Exporting"
        onExportCsv={onExportCsv}
      />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Export" }));
  return onExportCsv;
}

async function openRules() {
  fireEvent.click(await screen.findByRole("menuitem", { name: "exportFormats.byRules" }));
  await screen.findByRole("dialog");
}

async function chooseInRules(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "exportRules.export" }));
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

beforeEach(() => {
  vi.clearAllMocks();
  state.hasRules = true;
  state.billing = { featureFlags: zipFlags, scanPhotoZips: true };
  state.findMatching.mockResolvedValue(["b"]);
});

it("makes a photo ZIP of every chosen card", async () => {
  renderMenu();
  fireEvent.click(await screen.findByRole("menuitem", { name: "exportFormats.scanPhotosZip" }));
  await waitFor(() => expect(state.startZip).toHaveBeenCalledWith({ scanIds: ["a", "b"], name: "Box" }));
});

it("shows the photo ZIP as locked when the plan doesn't include it", async () => {
  state.billing = { featureFlags: zipFlags, scanPhotoZips: false };
  renderMenu();
  const item = await screen.findByRole("menuitem", { name: /exportFormats.scanPhotosZip/ });
  expect(item).toHaveAttribute("aria-disabled", "true");
  expect(item).toHaveTextContent("exportFormats.scanPhotosZipLocked");
});

it("hides the photo ZIP and rules while their flags are off", async () => {
  state.billing = { featureFlags: {} };
  state.hasRules = false;
  renderMenu();
  await screen.findByRole("menuitem", { name: csv.label });
  expect(screen.getAllByRole("menuitem")).toHaveLength(1);
});

it("exports only the cards that match the rules", async () => {
  const onExportCsv = renderMenu();
  await openRules();
  fireEvent.click(screen.getByRole("button", { name: "fill conditions" }));
  await chooseInRules(csv.label);
  await waitFor(() => expect(onExportCsv).toHaveBeenCalledWith(csv, undefined, ["b"]));
  expect(state.findMatching).toHaveBeenCalledWith({
    scanIds: ["a", "b"],
    rules: [expect.objectContaining({ conditions: [expect.objectContaining({ value: "rare" })] })],
  });
});

it("uses the same rules for the photo ZIP", async () => {
  renderMenu();
  await openRules();
  fireEvent.click(screen.getByRole("button", { name: "fill conditions" }));
  await chooseInRules("exportFormats.scanPhotosZip");
  await waitFor(() => expect(state.startZip).toHaveBeenCalledWith({ scanIds: ["b"], name: "Box" }));
});

it("doesn't export without a finished rule or when nothing matches", async () => {
  state.findMatching.mockResolvedValue([]);
  const onExportCsv = renderMenu();
  await openRules();
  await chooseInRules(csv.label);
  await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
  expect(state.findMatching).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "fill conditions" }));
  await chooseInRules(csv.label);
  await waitFor(() => expect(state.toastError).toHaveBeenCalledWith("exportRules.none"));
  expect(onExportCsv).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
