import { AppVersion } from "@/components/app-version";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { DesktopBridge } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ isFlagOn: true, copy: vi.fn() }));

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => mocks.isFlagOn,
}));
vi.mock("@/lib/clipboard", () => ({ copyWithToast: mocks.copy }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: { version?: string }) =>
      values?.version ? `${key} ${values.version}` : key,
  }),
}));

function renderVersion(bridge?: Partial<DesktopBridge>) {
  window.maultDesktop = bridge as DesktopBridge | undefined;
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TooltipProvider>
        <AppVersion />
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.stubGlobal("__APP_VERSION__", "1.2.3");
  mocks.isFlagOn = true;
  mocks.copy.mockReset();
});

afterEach(() => {
  delete window.maultDesktop;
  vi.unstubAllGlobals();
});

const getAppInfo = async () => ({ version: "9.8.7", channel: "development" as const });

it("shows and copies both versions in the desktop app", async () => {
  renderVersion({ getAppInfo });
  const button = await screen.findByRole("button", { name: /appVersionInfo.desktop 9\.8\.7/ });
  fireEvent.click(button);
  expect(mocks.copy.mock.calls[0][0]).toContain("Mault desktop: 9.8.7 (development)");
  expect(mocks.copy.mock.calls[0][0]).toContain("Mault web: ");
});

it("says the desktop version is unknown on shells that cannot report it", async () => {
  renderVersion({});
  expect(await screen.findByRole("button", { name: /desktopUnknown/ })).toBeTruthy();
});

it("shows only the web version in a browser", () => {
  renderVersion();
  expect(screen.queryByRole("button")).toBeNull();
});

it("shows only the web version while the flag is off", () => {
  mocks.isFlagOn = false;
  renderVersion({ getAppInfo });
  expect(screen.queryByRole("button")).toBeNull();
});
