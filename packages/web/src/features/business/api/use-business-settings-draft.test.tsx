import { useBusinessSettingsDraft } from "@/features/business/api/use-business-settings-draft";
import {
  DEFAULT_BUSINESS_PERMISSIONS,
  DEFAULT_BUYLIST_CONFIG,
  DEFAULT_MARKETPLACE_PRICING,
  DEFAULT_SELL_PRICE_CONFIG,
} from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const { marketplaces: _marketplaces, ...sellFromOlderApi } = DEFAULT_SELL_PRICE_CONFIG;
const settings = {
  buylist: DEFAULT_BUYLIST_CONFIG,
  sell: sellFromOlderApi,
  permissions: DEFAULT_BUSINESS_PERMISSIONS,
};

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/business/api/use-business", () => ({
  useBusinessAccess: () => ({ orgId: "org-1", settings, access: null, isLoading: false }),
}));

it("fills in marketplace pricing an older API doesn't send", () => {
  const client = new QueryClient();
  const { result } = renderHook(() => useBusinessSettingsDraft(), {
    wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  expect(result.current.form.getValues("sell.marketplaces")).toEqual(DEFAULT_MARKETPLACE_PRICING);
  expect(result.current.isDirty).toBe(false);
});
