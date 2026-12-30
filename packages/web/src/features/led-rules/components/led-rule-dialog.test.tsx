import { LedRuleDialog } from "@/features/led-rules/components/led-rule-dialog";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

const addLedRule = vi.fn(async (_rule: unknown) => ({ success: true, data: [] }));
const flags = { sentenceRows: false };

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: (key: string) => (key === "sortingRulesBuilder" ? flags.sentenceRows : true),
}));
vi.mock("@/features/led-rules/api/led-rules", () => ({
  addLedRule: (rule: unknown) => addLedRule(rule),
  updateLedRule: vi.fn(),
  ledRulesQueryOptions: () => ({ queryKey: ["led-rules"] }),
}));
vi.mock("@/features/companies/api/use-organization", () => ({
  useOrg: () => ({ activeOrg: { id: "org" } }),
}));
vi.mock("@/features/calibration/api/use-device", () => ({ useDevice: () => null }));
vi.mock("@/features/scanner/api/use-sorter-leds", () => ({
  useSorterLeds: () => ({ isConnected: false, canPlayEffects: false, playFlash: vi.fn() }),
}));
vi.mock("@/features/bins/api/use-bin-configs", () => ({
  useBinConfigs: () => ({
    ruleFieldDefinitions: [
      {
        field: "rarity",
        label: "Rarity",
        type: "enum",
        options: [{ value: "rare", label: "Rare" }],
        operators: [{ value: "in", label: "is any of" }],
      },
    ],
  }),
}));
vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({ activeCollection: null }),
}));

window.matchMedia = ((query: string) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as never;

async function pressSaveOnCardRule({ addsCondition }: { addsCondition: boolean }) {
  addLedRule.mockClear();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  if (addsCondition) fireEvent.click(screen.getByRole("button", { name: /ruleGroupEditor\.addCondition/ }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
}

test("a card rule with a condition saves", async () => {
  flags.sentenceRows = false;
  await pressSaveOnCardRule({ addsCondition: true });
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ trigger: "card", gameGuid: "game-guid" });
});

test("with the sorting rules builder on, a card rule is built with the same chips as the sorting page", async () => {
  flags.sentenceRows = true;
  addLedRule.mockClear();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  expect(screen.queryByRole("button", { name: /ruleGroupEditor\.addCondition/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "ruleBuilder.flow.addStep" }));
  fireEvent.click(await screen.findByRole("button", { name: "Rarity" }));
  fireEvent.click(await screen.findByRole("checkbox", { name: "Rare" }));
  fireEvent.click(screen.getByRole("button", { name: "ruleBuilder.flow.done" }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({
    rules: { conditions: [{ field: "rarity", value: ["rare"] }] },
  });
});

test("a card rule opened from the page, where the dialog starts closed as an event rule, saves", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  const queryClient = new QueryClient();
  const { rerender } = render(
    <QueryClientProvider client={queryClient}>
      <LedRuleDialog open={false} onOpenChange={() => {}} rule={null} trigger="event" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  rerender(
    <QueryClientProvider client={queryClient}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(await screen.findByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  fireEvent.click(screen.getByRole("button", { name: /ruleGroupEditor\.addCondition/ }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ trigger: "card", event: null });
});

test("a card rule saves after the dialog was last used for an event rule", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  const queryClient = new QueryClient();
  const dialog = (open: boolean, trigger: "card" | "event") => (
    <QueryClientProvider client={queryClient}>
      <LedRuleDialog open={open} onOpenChange={() => {}} rule={null} trigger={trigger} gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>
  );
  const { rerender } = render(dialog(true, "event"));
  await screen.findByLabelText("ruleDialog.name");
  rerender(dialog(false, "event"));
  rerender(dialog(true, "card"));
  fireEvent.change(await screen.findByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  fireEvent.click(screen.getByRole("button", { name: /ruleGroupEditor\.addCondition/ }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
});

test("a card rule saves after switching the trigger to event and back", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  fireEvent.click(screen.getByRole("button", { name: "triggers.event" }));
  await screen.findByLabelText("ruleDialog.event");
  fireEvent.click(screen.getByRole("button", { name: "triggers.card" }));
  fireEvent.click(await screen.findByRole("button", { name: "ruleDialog.save" }));
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ trigger: "card", event: null });
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ rules: { conditions: [expect.anything()] } });
});

test("a new card rule starts with one condition, like the mobile app", async () => {
  flags.sentenceRows = false;
  await pressSaveOnCardRule({ addsCondition: false });
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ rules: { conditions: [expect.anything()] } });
});

test("a new event rule starts with the first event chosen", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="event" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "No match" } });
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ trigger: "event", event: "noMatch" });
});

test("a sound and light rule with the lights off and no sound asks for one", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="event" gameGuid="game-guid" withSounds clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "No match" } });
  fireEvent.click(screen.getByRole("switch", { name: "unified.lightsSwitch" }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
  expect(await screen.findByText("validation.ruleOutputRequired")).toBeTruthy();
  expect(addLedRule).not.toHaveBeenCalled();
});

test("saving a card rule without a condition moves focus to the conditions", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" withSounds={false} clips={[]} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  fireEvent.click(screen.getByRole("button", { name: "common:a11y.removeCondition" }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
  const conditions = screen.getByRole("group", { name: "ruleDialog.conditions" });
  await vi.waitFor(() => expect(conditions.contains(document.activeElement)).toBe(true), { timeout: 5000 });
  expect(screen.getByText("validation.conditionsRequired")).toBeTruthy();
  expect(addLedRule).not.toHaveBeenCalled();
});
