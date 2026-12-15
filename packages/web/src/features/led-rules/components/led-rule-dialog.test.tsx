import { LedRuleDialog } from "@/features/led-rules/components/led-rule-dialog";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

const addLedRule = vi.fn(async () => ({ success: true, data: [] }));
const flags = { sentenceRows: false };

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: (key: string) => (key === "sortingRulesBuilder" ? flags.sentenceRows : true),
}));
vi.mock("@/features/led-rules/api/led-rules", () => ({
  addLedRule: (...args: unknown[]) => addLedRule(...(args as [])),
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
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  if (addsCondition) fireEvent.click(screen.getByRole("button", { name: /ruleGroupEditor\.addCondition/ }));
  fireEvent.click(screen.getByRole("button", { name: "ruleDialog.save" }));
}

test.each([false, true])("a card rule with a condition saves (sentence rows: %s)", async (usesSentenceRows) => {
  flags.sentenceRows = usesSentenceRows;
  await pressSaveOnCardRule({ addsCondition: true });
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ trigger: "card", gameGuid: "game-guid" });
});

test("a card rule opened from the page, where the dialog starts closed as an event rule, saves", async () => {
  flags.sentenceRows = false;
  addLedRule.mockClear();
  const queryClient = new QueryClient();
  const { rerender } = render(
    <QueryClientProvider client={queryClient}>
      <LedRuleDialog open={false} onOpenChange={() => {}} rule={null} trigger="event" gameGuid="game-guid" />
    </QueryClientProvider>,
  );
  rerender(
    <QueryClientProvider client={queryClient}>
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" />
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
      <LedRuleDialog open={open} onOpenChange={() => {}} rule={null} trigger={trigger} gameGuid="game-guid" />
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
      <LedRuleDialog open onOpenChange={() => {}} rule={null} trigger="card" gameGuid="game-guid" />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("ruleDialog.name"), { target: { value: "Rare cards" } });
  fireEvent.click(screen.getByRole("button", { name: /ruleGroupEditor\.addCondition/ }));
  fireEvent.click(screen.getByRole("button", { name: "triggers.event" }));
  await screen.findByLabelText("ruleDialog.event");
  fireEvent.click(screen.getByRole("button", { name: "triggers.card" }));
  fireEvent.click(await screen.findByRole("button", { name: "ruleDialog.save" }));
  await vi.waitFor(() => expect(addLedRule).toHaveBeenCalled());
  expect(addLedRule.mock.calls[0][0]).toMatchObject({ trigger: "card", event: null });
  expect((addLedRule.mock.calls[0][0] as { rules: { conditions: unknown[] } }).rules.conditions).toHaveLength(1);
});

test("saving a card rule without a condition moves focus to the conditions", async () => {
  flags.sentenceRows = false;
  await pressSaveOnCardRule({ addsCondition: false });
  const conditions = screen.getByRole("group", { name: "ruleDialog.conditions" });
  await vi.waitFor(() => expect(conditions.contains(document.activeElement)).toBe(true));
  expect(screen.getByText("validation.conditionsRequired")).toBeTruthy();
  expect(addLedRule).not.toHaveBeenCalled();
});
