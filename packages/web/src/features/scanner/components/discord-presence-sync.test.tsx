import { DiscordPresenceSection } from "@/features/account/components/discord-presence-section";
import { DiscordPresenceSync } from "@/features/scanner/components/discord-presence-sync";
import { setStationScanActivity } from "@/features/scanner/lib/station-scan-activity-store";
import { setDiscordPresenceEnabled } from "@/lib/discord-presence-preference";
import type { DesktopBridge } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ isFlagOn: true }));

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => mocks.isFlagOn,
}));
vi.mock("@/components/device-setting-badge", () => ({ DeviceSettingBadge: () => null }));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: { game?: string; count?: number }) =>
      [key, values?.game ?? values?.count].filter((part) => part !== undefined).join(" "),
  }),
}));

const setDiscordPresence = vi.fn();

function renderPresence(supportsDiscordPresence?: boolean) {
  window.maultDesktop = {
    setDiscordPresence,
    getAppInfo: async () => ({ version: "1.0.0", channel: "production", supportsDiscordPresence }),
  } as Partial<DesktopBridge> as DesktopBridge;
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <DiscordPresenceSection />
      <DiscordPresenceSync />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mocks.isFlagOn = true;
  setDiscordPresence.mockReset();
  setDiscordPresenceEnabled(false);
});

afterEach(() => {
  setStationScanActivity("one", null);
  setStationScanActivity("two", null);
  setDiscordPresenceEnabled(false);
  delete window.maultDesktop;
});

it("shares nothing until the setting is switched on, and clears it when switched off", async () => {
  renderPresence(true);
  const setting = await screen.findByRole("switch");
  expect(setDiscordPresence).not.toHaveBeenCalled();
  fireEvent.click(setting);
  expect(setDiscordPresence).toHaveBeenLastCalledWith({
    details: "discordPresence.idle",
    state: undefined,
    startedAt: undefined,
  });
  fireEvent.click(setting);
  expect(setDiscordPresence).toHaveBeenLastCalledWith(null);
});

it("adds up every sorter and names the game only when they all scan the same one", async () => {
  setDiscordPresenceEnabled(true);
  const { unmount } = renderPresence(true);
  await waitFor(() => expect(setDiscordPresence).toHaveBeenCalled());

  act(() => setStationScanActivity("one", { isRunning: true, cardsScanned: 5, gameName: "Magic" }));
  const first = setDiscordPresence.mock.lastCall![0];
  expect(first).toMatchObject({
    details: "discordPresence.scanningGame Magic",
    state: "discordPresence.cardsScanned 5",
  });
  expect(first.startedAt).toBeGreaterThan(0);

  act(() => setStationScanActivity("two", { isRunning: true, cardsScanned: 3, gameName: "Pokémon" }));
  expect(setDiscordPresence).toHaveBeenLastCalledWith({
    details: "discordPresence.scanning",
    state: "discordPresence.cardsScanned 8",
    startedAt: first.startedAt,
  });

  act(() => {
    setStationScanActivity("one", { isRunning: false, cardsScanned: 5, gameName: "Magic" });
    setStationScanActivity("two", null);
  });
  expect(setDiscordPresence).toHaveBeenLastCalledWith({
    details: "discordPresence.paused",
    state: "discordPresence.cardsScanned 5",
    startedAt: undefined,
  });

  unmount();
  expect(setDiscordPresence).toHaveBeenLastCalledWith(null);
});

it.each([
  ["the flag is off", false, true],
  ["the desktop app can't do it", true, undefined],
])("hides the setting and shares nothing when %s", async (_reason, isFlagOn, isSupported) => {
  mocks.isFlagOn = isFlagOn;
  setDiscordPresenceEnabled(true);
  renderPresence(isSupported);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  expect(screen.queryByRole("switch")).toBeNull();
  expect(setDiscordPresence).not.toHaveBeenCalled();
});
