import { expect, it, vi } from "vitest";
import { getBillingStatus } from "./billing";

const mocks = vi.hoisted(() => ({
  apiGet: vi.fn(),
  loadServerVersion: vi.fn(),
}));
vi.mock("@/lib/api/client", () => ({ apiGet: mocks.apiGet, apiPost: vi.fn() }));
vi.mock("@/lib/server-version", () => ({ loadServerVersion: mocks.loadServerVersion }));

it("loads feature flags from the billing status on self-hosted instances without billing", async () => {
  mocks.loadServerVersion.mockResolvedValue({ billingEnabled: false });
  mocks.apiGet.mockResolvedValue({
    success: true,
    data: { plan: "free", featureFlags: { thermalRollLabels: true } },
  });
  const status = await getBillingStatus();
  expect(mocks.apiGet).toHaveBeenCalledWith("/api/billing");
  expect(status.data?.featureFlags?.thermalRollLabels).toBe(true);
});
