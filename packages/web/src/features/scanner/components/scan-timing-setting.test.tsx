import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ScanTimingSetting } from "./scan-timing-setting";

const mocks = vi.hoisted(() => ({ load: vi.fn(), save: vi.fn() }));
vi.mock("@/hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock("@/features/companies/api/use-organization", () => ({ useOrg: () => ({ activeOrg: { id: "org-a" } }) }));
vi.mock("@/features/scanner/api/scan-timings", () => ({
  scanTimingSettingsOptions: (orgId: string) => ({ queryKey: ["scan-timing-settings", orgId], queryFn: mocks.load, retry: false }),
  scanTimingReportOptions: (orgId: string) => ({ queryKey: ["scan-timing-report", orgId] }),
  configureScanTiming: mocks.save,
}));
vi.mock("./scan-timing-report", () => ({ ScanTimingReport: () => <p>Report contents</p> }));

afterEach(() => { cleanup(); vi.clearAllMocks(); });
function showSettings() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><ScanTimingSetting /></QueryClientProvider>);
}

describe("scan timing setting", () => {
  it("enables logging for the active organization and reveals the report action", async () => {
    mocks.load.mockResolvedValue({ enabled: false });
    mocks.save.mockResolvedValue({ enabled: true, records: [], limit: 500, droppedRecords: 0 });
    showSettings();
    const toggle = await screen.findByRole("switch", { name: "timing.toggle" });
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByRole("button", { name: "timing.view" })).not.toBeInTheDocument();
    await userEvent.click(toggle);
    expect(mocks.save).toHaveBeenCalledWith("org-a", true);
    expect(await screen.findByRole("button", { name: "timing.view" })).toBeInTheDocument();
  });
  it("shows a retryable error when the settings cannot be loaded", async () => {
    mocks.load.mockRejectedValue(new Error("offline"));
    showSettings();
    expect(await screen.findByText("timing.loadFailed")).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});
