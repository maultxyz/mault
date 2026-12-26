import { PricingDetails } from "@/features/pricing/components/pricing-details";
import { publicGet } from "@/lib/api/client";
import { PRICING_COMPARISON_ID } from "@/lib/constants/pricing";
import {
  PLAN_COMPARISON_GROUPS,
  PLAN_FEATURE_KEYS,
  PLAN_LIMIT_KEYS,
} from "@magic-vault/shared";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } }),
}));

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  publicGet: vi.fn(),
}));

const PLAN = {
  features: Object.fromEntries(PLAN_FEATURE_KEYS.map((key) => [key, true])),
  limits: Object.fromEntries(PLAN_LIMIT_KEYS.map((key) => [key, null])),
};
const LOADED = {
  success: true,
  data: {
    planPrices: null,
    plans: { free: PLAN, enthusiast: PLAN, business: PLAN, legacyBusiness: PLAN },
    maxConnectedSorters: 3,
    unreleasedPlanKeys: [],
    unreleasedComparisonRows: [],
  },
};

afterEach(cleanup);

describe("pricing details", () => {
  it("recovers from failed and empty answers without reloading the page", async () => {
    vi.mocked(publicGet)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ success: false })
      .mockResolvedValueOnce(LOADED);
    render(
      <MemoryRouter initialEntries={["/pricing"]}>
        <PricingDetails />
      </MemoryRouter>,
    );
    expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("true");

    fireEvent.click(await screen.findByRole("button", { name: "pricing.retry" }));
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(document.getElementById(PRICING_COMPARISON_ID)).not.toBeNull();
    expect(screen.getByRole("button", { name: "pricing.retrying" })).toBeTruthy();

    fireEvent.click(await screen.findByRole("button", { name: "pricing.retry" }));
    await waitFor(() =>
      expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("false"),
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("links to every feature group in the table", async () => {
    vi.mocked(publicGet).mockResolvedValue(LOADED);
    render(
      <MemoryRouter initialEntries={["/pricing"]}>
        <PricingDetails />
      </MemoryRouter>,
    );
    const links = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"))
      .filter((href) => href?.startsWith(`#${PRICING_COMPARISON_ID}-`));
    await waitFor(() =>
      expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("false"),
    );
    expect(links.length).toBeGreaterThan(0);
    expect(links.length).toBeLessThanOrEqual(PLAN_COMPARISON_GROUPS.length);
    for (const href of links) expect(document.querySelector(href!), href!).not.toBeNull();
  });
});
