import PriceLabelsPage from "@/app/routes/app/price-labels";
import { TooltipProvider } from "@/components/ui/tooltip";
import business from "@/locales/en/business.json";
import common from "@/locales/en/common.json";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import i18next from "i18next";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";

const LOADED_CARDS = {
  cards: [{ scanId: "scan-1", card: { name: "Sol Ring" }, sellPrice: 2, isFoil: false }],
  total: 1,
  currency: "USD",
  sourceName: "Binder",
};

vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org-1" } }) }));
vi.mock("@/features/business/api/use-business", () => ({ useBusinessAccess: () => ({ access: { isLocked: false } }) }));
vi.mock("@/features/business/api/use-business-stages", () => ({ useBusinessStages: () => [] }));
vi.mock("@/features/business/api/business", () => ({
  priceLabelCardsQueryOptions: () => ({ queryKey: ["labels"], queryFn: async () => LOADED_CARDS }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => true }));
vi.mock("@/features/business/components/business-tour", () => ({ BusinessTour: () => null }));
vi.mock("@/features/business/components/pos-export-menu", () => ({ PosExportMenu: () => null }));
vi.mock("@/features/business/components/price-label-card-list", () => ({ PriceLabelCardList: () => null }));
vi.mock("@/features/business/components/price-label-preview", () => ({ PriceLabelPreview: () => null }));
vi.mock("@/features/business/components/price-label-setup", () => ({ PriceLabelSetup: () => null }));
vi.mock("@/features/business/components/price-label-source-fields", () => ({ PriceLabelSourceFields: () => null }));

const i18n = i18next.createInstance();
void i18n.init({ lng: "en", resources: { en: { business, common } }, interpolation: { escapeValue: false } });

it("lets you print as soon as the cards of a linked source load", async () => {
  render(
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={new QueryClient()}>
        <TooltipProvider>
          <MemoryRouter initialEntries={["/?source=collection&guid=6f1c1c1e-0f6b-4b51-9d0c-3f6d2f0f7a11"]}>
            <PriceLabelsPage />
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </I18nextProvider>,
  );
  const printButton = await screen.findByRole("button", { name: common.labelSheets.print });
  await waitFor(() => expect(printButton).toBeEnabled());
});
