import { FlowEditorProvider, useFlowEditor } from "@/features/bins/api/flow-editor";
import { BinConfigPanel } from "@/features/bins/components/bin-config-panel";
import { FlowQuestionEditor } from "@/features/bins/components/flow-question-editor";
import { applyBinDrafts } from "@/features/bins/lib/bin-drafts";
import { rulePreviewCardsQueryOptions } from "@/features/collections/api/collection-cards";
import { buildFieldDefinition, type BinConfig } from "@magic-vault/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useCallback, useMemo, useState, type ReactNode } from "react";
import { expect, test, vi } from "vitest";

const rarity = buildFieldDefinition({
  field: "rarity",
  label: "Rarity",
  type: "enum",
  path: "rarity",
  options: [
    { value: "rare", label: "Rare" },
    { value: "mythic", label: "Mythic" },
  ],
});

const saved: BinConfig[] = [
  {
    guid: "a",
    binNumber: 1,
    rules: {
      id: "root",
      combinator: "and",
      conditions: [{ id: "c", field: "rarity", operator: "in", value: ["rare"] }],
    },
  },
  { guid: "b", binNumber: 2, isCatchAll: true, rules: { id: "r2", combinator: "and", conditions: [] } },
];

const store: { current: Record<string, unknown> } = { current: {} };

vi.mock("@/features/bins/api/use-bin-configs", () => ({
  useBinConfigs: () => store.current,
}));
vi.mock("@/components/unsaved-changes-guard", () => ({
  UnsavedChangesGuard: () => null,
}));
vi.mock("@/features/collections/api/use-collections", () => ({
  useCollections: () => ({ activeCollection: { guid: "g", lang: "en" }, collections: [] }),
}));
vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => false,
}));

window.matchMedia = ((query: string) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as never;

let editor: ReturnType<typeof useFlowEditor>;
let latestDraftConfigs: BinConfig[] = saved;

function Store({ children }: { children: ReactNode }) {
  const [binDrafts, setBinDrafts] = useState<Record<number, never>>({});
  const setBinDraft = useCallback(
    (binNumber: number, values: unknown) =>
      setBinDrafts((current) => {
        if (!values) {
          if (!(binNumber in current)) return current;
          const { [binNumber]: _removed, ...rest } = current;
          return rest;
        }
        return { ...current, [binNumber]: values } as never;
      }),
    [],
  );
  const draftConfigs = useMemo(() => applyBinDrafts(saved, binDrafts), [binDrafts]);
  latestDraftConfigs = draftConfigs;
  store.current = {
    selectedConfig: saved[0],
    configs: saved,
    draftConfigs,
    keepsBinDrafts: true,
    usesRuleBuilder: true,
    binDrafts,
    setBinDraft,
    clearBinDrafts: () => setBinDrafts({}),
    setSelectedBin: () => {},
    selectedBin: 1,
    isPending: false,
    fieldDefinitions: [rarity],
    ruleFieldDefinitions: [rarity],
    setBinFormDirty: () => {},
    effectiveMode: {},
    isModeDirty: false,
    selectedSet: null,
    save: () => {},
    saveAsync: async () => true,
  };
  return <FlowEditorProvider>{children}</FlowEditorProvider>;
}

function Inner() {
  editor = useFlowEditor();
  return <BinConfigPanel key={"1-" + editor.panelSeed} hidesRules />;
}

test("a flow edit to the selected bin survives the panel remount", () => {
  render(
    <StrictMode>
      <Store>
        <Inner />
      </Store>
    </StrictMode>,
  );
  act(() =>
    editor.updateRules(1, (rules) => ({
      ...rules,
      conditions: [{ id: "c", field: "rarity", operator: "in", value: ["mythic"] }],
    })),
  );
  expect(latestDraftConfigs[0].rules.conditions[0]).toMatchObject({ value: ["mythic"] });
});

test("toggling a value in a chip updates the recent cards count", async () => {
  const client = new QueryClient();
  client.setQueryData(rulePreviewCardsQueryOptions("g").queryKey, {
    items: [{ scanId: "s1", card: { name: "A", rarity: "mythic" }, isFoil: false }],
  } as never);
  render(
    <QueryClientProvider client={client}>
      <Store>
        <FlowQuestionEditor />
      </Store>
    </QueryClientProvider>,
  );
  const statusText = () =>
    screen
      .getAllByRole("status")
      .map((node) => node.textContent)
      .join("|");
  const before = statusText();
  const chip = screen
    .getAllByRole("button")
    .find((button) => button.getAttribute("aria-haspopup") === "dialog");
  fireEvent.click(chip!);
  const boxes = await screen.findAllByRole("checkbox");
  fireEvent.click(boxes[1]);
  expect(statusText()).not.toBe(before);
});

test("removing a condition in the classic editor updates the count", () => {
  const client = new QueryClient();
  client.setQueryData(rulePreviewCardsQueryOptions("g").queryKey, {
    items: [{ scanId: "s1", card: { name: "A", rarity: "rare" }, isFoil: false }],
  } as never);
  render(
    <StrictMode>
      <QueryClientProvider client={client}>
        <Store>
          <BinConfigPanel />
        </Store>
      </QueryClientProvider>
    </StrictMode>,
  );
  const statusText = () =>
    screen
      .getAllByRole("status")
      .map((node) => node.textContent)
      .join("|");
  const before = statusText();
  const remove = screen
    .getAllByRole("button")
    .find((button) => /remove/i.test(button.getAttribute("aria-label") ?? ""));
  fireEvent.click(remove!);
  expect(statusText()).not.toBe(before);
});

test("a recent card explains why it lands in the bin", async () => {
  const client = new QueryClient();
  client.setQueryData(rulePreviewCardsQueryOptions("g").queryKey, {
    items: [{ scanId: "s1", card: { name: "A", rarity: "rare" }, isFoil: false }],
  } as never);
  render(
    <QueryClientProvider client={client}>
      <Store>
        <FlowQuestionEditor />
      </Store>
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "ruleBuilder.preview.why" }));
  expect(await screen.findByText("sortTest.rulesChecked")).toBeTruthy();
});
