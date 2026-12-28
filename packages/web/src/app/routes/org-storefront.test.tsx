import OrgStorefrontPage from "@/app/routes/org-storefront";
import { publicQueryClient } from "@/lib/query-client";
import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ fetchPublicCards: vi.fn() }));
vi.mock("@/features/public-cards/api/public-cards", () => ({
  fetchPublicCards: mocks.fetchPublicCards,
  isPublicCardsUnavailableError: () => false,
}));
vi.mock("@/components/route-loading-fallback", () => ({ RouteLoadingFallback: () => <p>neutral loading</p> }));
vi.mock("@/features/business/components/shop-catalog-page-content", () => ({
  ShopCatalogPageContent: ({ catalogGuid }: { catalogGuid: string }) => <p>catalog {catalogGuid}</p>,
}));
vi.mock("@/features/org-profile/components/org-profile-page-content", () => ({
  OrgProfilePageContent: ({ handle }: { handle: string }) => <p>profile {handle}</p>,
}));

beforeEach(() => {
  publicQueryClient.clear();
  mocks.fetchPublicCards.mockReset();
});

it.each([
  [{ name: "Shop", handle: "shop", shopCatalogGuid: "c-1" }, "catalog c-1"],
  [{ name: "Shop", handle: "shop", shopCatalogGuid: null }, "profile shop"],
])("shows the neutral loading screen until it knows what the domain opens", async (storefront, content) => {
  mocks.fetchPublicCards.mockResolvedValue(storefront);
  render(<OrgStorefrontPage />);
  expect(screen.getByText("neutral loading")).toBeInTheDocument();
  expect(await screen.findByText(content)).toBeInTheDocument();
});
