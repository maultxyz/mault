import { PriceWarningReport } from "@/features/business/components/price-warning-report";
import { PriceWarningSettingsFields } from "@/features/business/components/price-warning-settings-fields";
import { PriceWarningsCallout } from "@/features/business/components/price-warnings-callout";
import type { BusinessSettingsDraftValues, PriceWarning } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";

const LATEST_WARNED_AT = "2026-12-22T04:00:00.000Z";
const SCAN_ID = "11111111-1111-4111-8111-111111111111";
const apiGet = vi.fn();
const apiPost = vi.fn();
const state = { isMobile: false, canManageSettings: true, isFlagOn: true };

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiGet: (path: string) => apiGet(path),
  apiPost: (path: string, body: unknown) => apiPost(path, body),
}));
vi.mock("@/features/business/api/use-has-business-tools", () => ({ useHasBusinessTools: () => true }));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => state.isFlagOn }));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org-1" } }),
}));
vi.mock("@/features/business/api/use-business", () => ({
  useBusinessAccess: () => ({
    orgId: "org-1",
    access: { canViewActivity: true, canManageSettings: state.canManageSettings },
  }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => state.isMobile }));
vi.mock("@/hooks/use-price-source", () => ({ usePriceSource: () => ({ source: "tcgplayer" }) }));
vi.mock("@/features/cards/components/collection-card-detail-drawer", () => ({
  CollectionCardDetailDrawer: () => null,
}));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const warning: PriceWarning = {
  scanId: SCAN_ID,
  collectionGuid: "22222222-2222-4222-8222-222222222222",
  cardName: "Lightning Bolt",
  setCode: "lea",
  collectorNumber: "161",
  isFoil: false,
  condition: "NM",
  previousPrice: 10,
  nextPrice: 15,
  previousSellPrice: 11,
  sellPrice: 16,
  hasFixedSellPrice: false,
  currency: "usd",
  warnedAt: LATEST_WARNED_AT,
};

function renderWithClient(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{children}</QueryClientProvider>);
}

function SettingsForm() {
  const { control } = useForm<BusinessSettingsDraftValues>({
    defaultValues: {
      sell: { priceWarnings: { isEnabled: false, percent: 20, amount: null, minPrice: 1 } },
    },
  });
  const settings = useWatch({ control, name: "sell.priceWarnings" });
  return (
    <>
      <PriceWarningSettingsFields control={control} disabled={false} />
      <output>{JSON.stringify(settings)}</output>
    </>
  );
}

describe("price warnings", () => {
  beforeEach(() => {
    Object.assign(state, { isMobile: false, canManageSettings: true, isFlagOn: true });
    apiGet.mockReset().mockImplementation((path: string) =>
      Promise.resolve({
        success: true,
        data: path.endsWith("/summary")
          ? { count: 1, latestWarnedAt: LATEST_WARNED_AT }
          : { entries: [warning], total: 1, page: 1, pageSize: 50 },
      }),
    );
    apiPost.mockReset().mockResolvedValue({ success: true, data: { reviewedCount: 1 } });
  });

  it.each([false, true])("lists the cards and marks one reviewed (mobile: %s)", async (isMobile) => {
    state.isMobile = isMobile;
    renderWithClient(<PriceWarningReport onShowAllChanges={null} />);
    expect(await screen.findByText("Lightning Bolt")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "priceWarnings.markCardReviewed" }));
    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith("/api/business/price-warnings/reviewed", { scanIds: [SCAN_ID] }),
    );
  });

  it("marks everything up to the newest shown warning reviewed", async () => {
    renderWithClient(<PriceWarningReport onShowAllChanges={null} />);
    fireEvent.click(await screen.findByRole("button", { name: "priceWarnings.markAllReviewed" }));
    await waitFor(() =>
      expect(apiPost).toHaveBeenCalledWith("/api/business/price-warnings/reviewed", {
        warnedUpTo: LATEST_WARNED_AT,
      }),
    );
  });

  it("hides the review buttons from people who can't manage settings", async () => {
    state.canManageSettings = false;
    renderWithClient(<PriceWarningReport onShowAllChanges={null} />);
    expect(await screen.findByText("Lightning Bolt")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /mark/i })).toBeNull();
  });

  it("opens the filtered list from the callout", async () => {
    const onShowCards = vi.fn();
    renderWithClient(<PriceWarningsCallout onShowCards={onShowCards} />);
    fireEvent.click(await screen.findByRole("button", { name: "priceWarnings.showCards" }));
    expect(onShowCards).toHaveBeenCalledOnce();
  });

  it("asks the server for nothing while the flag is off", () => {
    state.isFlagOn = false;
    renderWithClient(<PriceWarningsCallout onShowCards={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(apiGet).not.toHaveBeenCalled();
  });

  it("clears a limit to null and accepts the other one", () => {
    renderWithClient(<SettingsForm />);
    fireEvent.change(screen.getByLabelText("priceWarnings.settings.percent"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("priceWarnings.settings.amount"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("switch", { name: "priceWarnings.settings.enable" }));
    expect(JSON.parse(screen.getByRole("status").textContent ?? "")).toEqual({
      isEnabled: true,
      percent: null,
      amount: 5,
      minPrice: 1,
    });
  });
});
