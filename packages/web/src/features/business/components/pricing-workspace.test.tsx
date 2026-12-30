import { PricingWorkspace } from "@/features/business/components/pricing-workspace";
import type { BusinessSettingsDraft, PricingDrafts } from "@/lib/interfaces/business";
import type { OrgSettingsDraft } from "@/lib/interfaces/settings";
import {
  DEFAULT_BUSINESS_PERMISSIONS,
  DEFAULT_BUYLIST_CONFIG,
  DEFAULT_CONDITION_MULTIPLIERS,
  DEFAULT_SELL_PRICE_CONFIG,
  FALLBACK_PRICING_RULE_ID,
  MARKETPLACES,
  type BusinessSettingsDraftValues,
  type OrgSettingsDraftFormValues,
  type PricingPipelineExample,
  type PricingPipelineRequest,
  type PricingRule,
} from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

const SCAN_ID = "11111111-1111-4111-8111-111111111111";
const RULE_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const RULE_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const WAIT = { timeout: 4000 };
const apiPost = vi.fn();
const apiGet = vi.fn();
const save = vi.fn();
let latestRules: PricingRule[] = [];

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
    i18n: { language: "en" },
  }),
}));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiPost: (path: string, body: unknown) => apiPost(path, body),
  apiGet: (path: string) => apiGet(path),
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org-1" } }),
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({ useFeatureFlag: () => true }));
vi.mock("@/features/business/api/use-business", () => ({
  useBusinessAccess: () => ({
    orgId: "org-1",
    access: { canManagePricing: true, canManageListings: true },
    settings: { sell: { rulesUpdatedAt: null, lastRepricedAt: "2026-12-20T04:00:00.000Z" } },
  }),
}));
vi.mock("@/features/business/api/use-price-update-card-count", () => ({ usePriceUpdateCardCount: () => 0 }));
vi.mock("@/features/business/api/use-business-stages", () => ({
  useBusinessWorkflowEnabled: () => true,
  useBusinessStages: () => [{ stage: "listings", views: ["listings"], path: "/app/orders/listings" }],
}));
vi.mock("@/features/business/components/business-page-header", () => ({
  BusinessPageHeader: ({ actions }: { actions: ReactNode }) => <header>{actions}</header>,
}));
vi.mock("@/features/business/components/business-tour", () => ({ BusinessTour: () => null }));
vi.mock("@/features/business/api/use-pricing-workspace-views", () => ({
  usePricingWorkspaceViews: () => ["held", "base", "rule", "newRule", "buy", "marketplaces", "schedule"],
}));
vi.mock("@/features/business/api/use-price-warnings", () => ({ usePriceWarningsEnabled: () => false }));
vi.mock("@/components/unsaved-changes-guard", () => ({ UnsavedChangesGuard: () => null }));
vi.mock("@/features/business/api/use-marketplace-listings-enabled", () => ({
  useMarketplacePriceUpdatesEnabled: () => true,
  useMarketplaceListingsEnabled: () => true,
  useReleasedMarketplaces: () => MARKETPLACES,
}));
vi.mock("@/features/business/components/reprice-dialog", () => ({ RepriceDialog: () => null }));
vi.mock("@/features/cards/components/collection-card-detail-drawer", () => ({
  CollectionCardDetailDrawer: () => null,
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/use-price-source", () => ({
  usePriceSource: () => ({ source: "tcgplayer", format: (price: number) => `$${price}` }),
}));

function rule(id: string, name: string): PricingRule {
  return {
    ...DEFAULT_SELL_PRICE_CONFIG.fallbackRule,
    id,
    name,
    price: { ...DEFAULT_SELL_PRICE_CONFIG.fallbackRule.price, adjustPercent: -5, rounding: "none" },
  };
}

const EXAMPLE: PricingPipelineExample = {
  scanId: SCAN_ID,
  collectionGuid: "22222222-2222-4222-8222-222222222222",
  cardName: "Lightning Bolt",
  setCode: "m11",
  collectorNumber: "149",
  imageUrl: null,
  isFoil: false,
  condition: "LP",
  conditionPercent: 90,
  nearMintPrice: 10,
  marketPrice: 9,
  ruleId: RULE_A,
  steps: { input: "orgMarket", startPrice: 9, adjustedPrice: 8.55, limit: null, limitedPrice: 8.55, finalPrice: 8.55 },
  hasFixedPrice: false,
  sellPrice: 8.55,
  currentSellPrice: 8.75,
  buyPrice: 5.4,
};

async function invalidPathOf(form: ReturnType<typeof useForm<BusinessSettingsDraftValues>>) {
  if (form.getValues("buylist.minCardValue") >= 0) return null;
  form.setError("buylist.minCardValue", { type: "too_small" });
  return { draft: "business" as const, path: "buylist.minCardValue" };
}

function Harness() {
  const orgForm = useForm<OrgSettingsDraftFormValues>({
    defaultValues: { priceSource: "tcgplayer", conditionMultipliers: DEFAULT_CONDITION_MULTIPLIERS },
  });
  const form = useForm<BusinessSettingsDraftValues>({
    defaultValues: {
      sell: { ...DEFAULT_SELL_PRICE_CONFIG, rules: [rule(RULE_A, "Chase cards"), rule(RULE_B, "Cheap cards")] },
      buylist: DEFAULT_BUYLIST_CONFIG,
      permissions: DEFAULT_BUSINESS_PERMISSIONS,
    },
  });
  latestRules = form.watch("sell.rules");
  const drafts: PricingDrafts = {
    orgDraft: {
      control: orgForm.control,
      isDirty: orgForm.formState.isDirty,
      canManageOrgSettings: true,
      isLoading: false,
      isSaving: false,
    } as unknown as OrgSettingsDraft,
    businessDraft: {
      form,
      control: form.control,
      isDirty: form.formState.isDirty,
      canManage: true,
      isLoading: false,
      isSaving: false,
    } as unknown as BusinessSettingsDraft,
    isDirty: orgForm.formState.isDirty || form.formState.isDirty,
    isSaving: false,
    save: async () => {
      save();
      return invalidPathOf(form);
    },
    discard: () => {
      orgForm.reset();
      form.reset();
    },
  };
  return <PricingWorkspace drafts={drafts} />;
}

function renderWorkspace(search = "") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/app/orders/pricing${search}`]}>
        <Harness />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const rail = () => screen.getByRole("navigation");
const requests = () => apiPost.mock.calls.map(([, body]) => body as PricingPipelineRequest);

describe("pricing workspace", () => {
  beforeEach(() => {
    save.mockReset();
    Element.prototype.scrollIntoView = vi.fn();
    apiPost.mockReset();
    apiGet.mockReset();
    apiGet.mockImplementation((path: string) =>
      Promise.resolve({
        success: true,
        data: path.includes("/summary")
          ? { ruleCounts: [{ ruleId: RULE_A, count: 212 }] }
          : path.startsWith("/api/collections")
            ? [{ guid: EXAMPLE.collectionGuid, name: "Showcase", game: { key: "mtg", name: "Magic" } }]
            : path.startsWith("/api/games")
              ? []
              : { cards: [EXAMPLE] },
      }),
    );
    apiPost.mockImplementation((_path: string, body: PricingPipelineRequest) =>
      Promise.resolve({
        success: true,
        data: {
          currency: "USD",
          currentCurrency: "USD",
          example: body.countsInventory ? null : EXAMPLE,
          inventory: body.countsInventory
            ? {
                cardCount: 713,
                changedCount: 12,
                totalBefore: 100,
                totalAfter: 96,
                ruleCounts: [{ ruleId: RULE_A, count: 200, changedCount: 12 }],
              }
            : null,
        },
      }),
    );
  });

  it("lets a held price be approved or kept, one card or all at once", async () => {
    apiGet.mockImplementation((path: string) =>
      Promise.resolve({
        success: true,
        data: path.includes("/attention")
          ? {
              entries: [{ ...EXAMPLE, previousPrice: 10, nextPrice: 15, currency: "USD", limit: null }],
              total: 3,
              page: 1,
              pageSize: 50,
              latestHeldAt: "2026-12-23T08:00:00.000Z",
            }
          : { ruleCounts: [], attention: { held: 3, atLimit: 0, noPrice: 0 } },
      }),
    );
    apiPost.mockResolvedValue({ success: true, data: { resolvedCount: 1 } });
    renderWorkspace("?view=held");
    expect(await screen.findByText("Lightning Bolt")).toBeInTheDocument();
    expect(await within(rail()).findByRole("link", { name: /views\.held.*3/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /held\.approveCard/ }));
    await waitFor(() =>
      expect(apiPost).toHaveBeenLastCalledWith("/api/business/pricing-pipeline/held", {
        decision: "approve",
        scanIds: [SCAN_ID],
      }),
    );
    const keep = screen.getByRole("button", { name: /held\.keepCard/ });
    await waitFor(() => expect(keep).toBeEnabled());
    fireEvent.click(keep);
    await waitFor(() =>
      expect(apiPost).toHaveBeenLastCalledWith("/api/business/pricing-pipeline/held", {
        decision: "keep",
        scanIds: [SCAN_ID],
      }),
    );
    const approveAll = screen.getByRole("button", { name: /held\.approveAll/ });
    await waitFor(() => expect(approveAll).toBeEnabled());
    fireEvent.click(approveAll);
    await waitFor(() =>
      expect(apiPost).toHaveBeenLastCalledWith("/api/business/pricing-pipeline/held", {
        decision: "approve",
        heldUpTo: "2026-12-23T08:00:00.000Z",
      }),
    );
  });

  it("opens on the prices that wait for a decision", async () => {
    apiGet.mockImplementation((path: string) =>
      Promise.resolve({
        success: true,
        data: path.includes("/summary")
          ? { ruleCounts: [], attention: { held: 3, atLimit: 0, noPrice: 0 } }
          : { entries: [], total: 0, page: 1, pageSize: 50, latestHeldAt: null },
      }),
    );
    renderWorkspace();
    expect(await screen.findByRole("heading", { name: "pricingWorkspace.views.held" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "pricingWorkspace.next.openListings" })).not.toBeInTheDocument();
  });

  it("opens on the first rule and leads to Listings when no price needs a decision", async () => {
    renderWorkspace();
    expect(await screen.findByRole("heading", { name: "Chase cards" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "pricingWorkspace.next.openListings" })).toHaveAttribute(
      "href",
      "/app/orders/listings",
    );
    fireEvent.click(within(rail()).getByRole("link", { name: /Cheap cards/ }));
    expect(await screen.findByRole("heading", { name: "Cheap cards" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "pricingWorkspace.next.openListings" })).not.toBeInTheDocument();
  });

  it("limits a rule to the collections that are ticked", async () => {
    renderWorkspace(`?rule=${RULE_A}`);
    fireEvent.click(await screen.findByRole("button", { name: "pricingRules.editor.cards.some" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Showcase" }));
    await waitFor(() => expect(latestRules[0].match.collectionGuids).toEqual([EXAMPLE.collectionGuid]));
  });

  it("shows the price a card gets on a marketplace with its own adjustment", async () => {
    renderWorkspace("?view=marketplaces");
    const [tcgplayer] = await screen.findAllByRole("spinbutton");
    fireEvent.change(tcgplayer, { target: { value: "10" } });
    expect(await screen.findByText(/tester\.listedAt .*TCGplayer/, undefined, WAIT)).toBeInTheDocument();
    expect(screen.getByText("$9.41 USD")).toBeInTheDocument();
  });

  it("asks to accept the liability notice before prices are sent automatically", async () => {
    renderWorkspace("?view=marketplaces");
    const name = "pricingWorkspace.marketplaces.send";
    const [send] = await screen.findAllByRole("switch", { name });
    fireEvent.click(send);
    fireEvent.click(await screen.findByRole("button", { name: "pricingWorkspace.marketplaces.liability.cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(send).not.toBeChecked();
    fireEvent.click(send);
    fireEvent.click(await screen.findByRole("button", { name: "pricingWorkspace.marketplaces.liability.confirm" }));
    await waitFor(() => expect(send).toBeChecked());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    fireEvent.click(send);
    expect(send).not.toBeChecked();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the first rule and shows how one of its cards gets its price", async () => {
    renderWorkspace("?tab=selling");
    expect(within(rail()).getByRole("link", { name: /Chase cards/ })).toHaveAttribute("aria-current", "page");
    const tester = screen.getByRole("region", { name: "pricingWorkspace.tester.heading" });
    expect(await within(tester).findByText("Lightning Bolt", undefined, WAIT)).toBeInTheDocument();
    expect(within(tester).getByText("$10.00 USD")).toBeInTheDocument();
    expect(within(tester).getByText("$9.00 USD")).toBeInTheDocument();
    expect(within(tester).getAllByText("$8.55 USD")).toHaveLength(2);
    expect(within(tester).getByText(/tester\.lowered .*5%/)).toBeInTheDocument();
    expect(within(tester).getByText(/tester\.ruleCards .*212/)).toBeInTheDocument();
    expect(requests()[0]).toMatchObject({ scanId: SCAN_ID, countsInventory: false });
  });

  it("edits a rule in place, prices the card again and counts what would change", async () => {
    renderWorkspace("?tab=selling");
    const amount = await screen.findByRole("spinbutton", { name: "pricingRules.editor.price.amountLabels.lower" });
    fireEvent.change(amount, { target: { value: "8" } });
    await waitFor(() => expect(latestRules[0].price.adjustPercent).toBe(-8));
    expect(latestRules[1].price.adjustPercent).toBe(-5);
    await waitFor(() => expect(requests().some((request) => request.countsInventory)).toBe(true), WAIT);
    expect(await screen.findByText(/status\.changes .*"changed":12.*"total":713/, undefined, WAIT)).toBeInTheDocument();
    expect(screen.getByText(/tester\.ruleChanges .*12/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /saveToReprice/ })).toBeDisabled();
  });

  it("never saves a half-finished rule and leads back to it", async () => {
    renderWorkspace("?tab=selling");
    const amount = await screen.findByRole("spinbutton", { name: "pricingRules.editor.price.amountLabels.lower" });
    fireEvent.change(amount, { target: { value: "" } });
    expect(await within(rail()).findByText("pricingWorkspace.rail.unfinished")).toBeInTheDocument();
    expect(latestRules[0].price.adjustPercent).toBe(-5);
    fireEvent.click(within(rail()).getByRole("link", { name: /Cheap cards/ }));
    expect(await screen.findByRole("heading", { name: "Cheap cards" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /unsavedChanges\.save/ }));
    expect(await screen.findByRole("heading", { name: "Chase cards" })).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(
        screen.getByRole("spinbutton", { name: "pricingRules.editor.price.amountLabels.lower" }),
      ).toHaveAttribute("aria-invalid", "true"),
    );
  });

  it("opens the view with the invalid field and focuses it when Save is refused", async () => {
    renderWorkspace("?view=buy");
    fireEvent.change(await screen.findByLabelText("settings.buylist.minCardValue"), { target: { value: "-5" } });
    fireEvent.click(within(rail()).getByRole("link", { name: /Cheap cards/ }));
    expect(await screen.findByRole("heading", { name: "Cheap cards" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /unsavedChanges\.save/ }));
    const field = await screen.findByLabelText("settings.buylist.minCardValue");
    await waitFor(() => expect(field).toHaveFocus());
    expect(field).toHaveAttribute("aria-invalid", "true");
  });

  it("adds, moves and deletes rules in the same draft, and Discard brings them back", async () => {
    renderWorkspace("?view=newRule");
    fireEvent.click(screen.getByRole("button", { name: /templates\.undercut\.name/ }));
    expect(await screen.findByRole("heading", { name: "pricingRules.templates.undercut.name" })).toBeInTheDocument();
    expect(latestRules).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: /pricingRules\.moveUp/ }));
    await waitFor(() => expect(latestRules[1].name).toBe("pricingRules.templates.undercut.name"));
    fireEvent.click(screen.getByRole("button", { name: /pricingWorkspace\.rule\.remove/ }));
    await waitFor(() => expect(latestRules.map((entry) => entry.id)).toEqual([RULE_A, RULE_B]));
    fireEvent.click(screen.getByRole("button", { name: /pricingWorkspace\.rule\.remove/ }));
    await waitFor(() => expect(latestRules.map((entry) => entry.id)).toEqual([RULE_B]));
    fireEvent.click(screen.getByRole("button", { name: /unsavedChanges\.discard/ }));
    await waitFor(() => expect(latestRules.map((entry) => entry.id)).toEqual([RULE_A, RULE_B]));
  });

  it("says when another rule prices the tested card", async () => {
    renderWorkspace(`?view=rule&rule=${FALLBACK_PRICING_RULE_ID}`);
    expect(await screen.findByText(/tester\.otherRule .*Chase cards/, undefined, WAIT)).toBeInTheDocument();
  });
});
