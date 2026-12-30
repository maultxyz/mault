import { ReadyToListNotice } from "@/features/business/components/ready-to-list-notice";
import type { BusinessOverviewListingCollection } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  collections: [] as BusinessOverviewListingCollection[],
  canMarkAll: false,
  markAll: vi.fn(),
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/features/business/api/use-business", () => ({
  useBusinessAccess: () => ({ orgId: "org-1", access: { canManageListings: true } }),
}));
vi.mock("@/features/business/api/use-marketplace-listings-enabled", () => ({
  useMarketplaceListingsEnabled: () => true,
}));
vi.mock("@/features/business/api/use-mark-ready-to-list", () => ({
  useMarkReadyToList: () => ({ canMarkAll: mocks.canMarkAll, isMarking: false, markAll: mocks.markAll }),
}));
vi.mock("@/features/business/api/business", () => ({
  businessOverviewQueryOptions: () => ({
    queryKey: ["overview"],
    queryFn: async () => ({
      listingReadiness: {
        readyCardCount: 0,
        notReadyCardCount: mocks.collections.reduce((sum, { notReadyCardCount }) => sum + notReadyCardCount, 0),
        collections: mocks.collections,
      },
    }),
  }),
}));

function collection(guid: string, notReadyCardCount: number): BusinessOverviewListingCollection {
  return { guid, name: guid, readyCardCount: 2, notReadyCardCount, listedCardCount: 0 };
}
function renderGuide(collections: BusinessOverviewListingCollection[]) {
  mocks.collections = collections;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <ReadyToListNotice />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
afterEach(() => {
  cleanup();
  mocks.canMarkAll = false;
  mocks.markAll.mockReset();
});

it("opens the unmarked cards directly when one collection has them", async () => {
  renderGuide([collection("binder", 4), collection("done", 0)]);
  const link = await screen.findByRole("link", { name: "pricingPage.readyToList.action" });
  expect(link.getAttribute("href")).toMatch(/binder.*notReady/);
});

it("lets people pick a collection when several have unmarked cards", async () => {
  renderGuide([collection("binder", 4), collection("done", 0), collection("bulk", 9)]);
  fireEvent.click(await screen.findByRole("button", { name: "pricingPage.readyToList.action" }));
  const links = await screen.findAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual([
    expect.stringMatching(/bulk.*notReady/),
    expect.stringMatching(/binder.*notReady/),
  ]);
});

it("marks every card ready in one step while still letting people choose", async () => {
  mocks.canMarkAll = true;
  renderGuide([collection("binder", 4), collection("bulk", 9)]);
  fireEvent.click(await screen.findByRole("button", { name: "readyToList.markAll" }));
  expect(mocks.markAll).toHaveBeenCalledWith({});
  expect(screen.getByRole("button", { name: "pricingPage.readyToList.action" })).toBeTruthy();
});

it("offers no mark all button while the feature is off", async () => {
  renderGuide([collection("binder", 4)]);
  await screen.findByRole("link", { name: "pricingPage.readyToList.action" });
  expect(screen.queryByRole("button", { name: "readyToList.markAll" })).toBeNull();
});
