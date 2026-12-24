import { MoveByRulesForm } from "@/features/storage/components/move-by-rules-form";
import type { MoveByRulesFormProps } from "@/lib/interfaces/storage";
import type { BinRuleGroup, StorageLocation } from "@magic-vault/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const moveByRules = vi.hoisted(() => vi.fn());
const sample = vi.hoisted(() => ({
  cards: [] as unknown[],
  isLoading: false,
  isError: false,
}));

vi.mock("@/features/storage/api/use-move-by-rules", () => ({
  useMoveByRules: () => moveByRules,
}));
vi.mock("@/features/storage/api/use-move-rules-sample", () => ({
  useMoveRulesSample: () => sample,
}));
vi.mock("@/features/bins/api/use-uses-rule-logic-builder", () => ({
  useUsesRuleLogicBuilder: () => true,
}));
vi.mock("@/features/bins/api/rule-field-scope", () => ({
  RuleFieldScopeProvider: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/features/bins/components/rule-conditions-editor", () => ({
  RuleConditionsEditor: ({
    group,
    onChange,
  }: {
    group: BinRuleGroup;
    onChange: (group: BinRuleGroup) => void;
  }) => (
    <button
      type="button"
      onClick={() =>
        onChange({
          ...group,
          conditions: [
            { id: "c", field: "rarity", operator: "equals", value: "rare" },
          ],
        })
      }
    >
      fill conditions
    </button>
  ),
}));
vi.mock("@/features/storage/components/move-target-select", () => ({
  MoveTargetSelect: ({
    id,
    onValueChange,
  }: {
    id: string;
    onValueChange: (target: string) => void;
  }) => (
    <input id={id} onChange={(event) => onValueChange(event.target.value)} />
  ),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, values?: { count?: number }) =>
      values?.count === undefined ? key : `${key} ${values.count}`,
  }),
}));

const props = (): MoveByRulesFormProps => ({
  scanIds: ["a", "b", "c"],
  sourceCollectionGuids: ["collection"],
  scope: {
    fieldDefinitions: [
      { field: "rarity", path: "rarity", label: "Rarity", type: "string", operators: [] },
    ] as unknown as MoveByRulesFormProps["scope"]["fieldDefinitions"],
    cardLanguage: "en",
  },
  locations: [
    { guid: "box", name: "Box" },
    { guid: "binder", name: "Binder" },
  ] as StorageLocation[],
  showLocations: true,
  collections: [],
  onMoved: vi.fn(),
  onClose: vi.fn(),
});

function fillForm() {
  fireEvent.click(screen.getByText("fill conditions"));
  fireEvent.change(screen.getByLabelText("moveDialog.targetLabel"), {
    target: { value: "box" },
  });
  fireEvent.change(screen.getByLabelText("moveRules.everythingElse"), {
    target: { value: "binder" },
  });
}

beforeEach(() => {
  moveByRules.mockReset();
  moveByRules.mockResolvedValue(true);
  sample.cards = [
    { scanId: "a", card: { name: "Rare card", rarity: "rare" } },
    { scanId: "b", card: { name: "Common card", rarity: "common" } },
    { scanId: "c", card: { name: "Other common card", rarity: "common" } },
  ];
});

test("an unfinished rule isn't submitted", async () => {
  render(<MoveByRulesForm {...props()} />);
  fireEvent.click(screen.getByText("moveDialog.confirm"));
  expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
  expect(moveByRules).not.toHaveBeenCalled();
});

test("the example follows the rules as they are edited", async () => {
  render(<MoveByRulesForm {...props()} />);
  expect(screen.getByText("moveRules.preview.landsHere 3")).toBeTruthy();
  fireEvent.click(screen.getByText("fill conditions"));
  expect(await screen.findByText("moveRules.preview.landsHere 1")).toBeTruthy();
  expect(screen.getByText("moveRules.preview.landsHere 2")).toBeTruthy();
});

test("submitting sends the rules once and closes", async () => {
  const formProps = props();
  render(<MoveByRulesForm {...formProps} />);
  fillForm();
  fireEvent.click(screen.getByText("moveDialog.confirm"));
  await waitFor(() => expect(formProps.onClose).toHaveBeenCalled());
  expect(moveByRules).toHaveBeenCalledTimes(1);
  expect(moveByRules.mock.calls[0][0]).toMatchObject({
    rules: [{ target: "box" }],
    fallbackTarget: "binder",
  });
  expect(formProps.onMoved).toHaveBeenCalled();
});

test("a failed move keeps the rules open", async () => {
  moveByRules.mockResolvedValue(false);
  const formProps = props();
  render(<MoveByRulesForm {...formProps} />);
  fillForm();
  fireEvent.click(screen.getByText("moveDialog.confirm"));
  await waitFor(() => expect(moveByRules).toHaveBeenCalled());
  expect(formProps.onClose).not.toHaveBeenCalled();
  expect(formProps.onMoved).not.toHaveBeenCalled();
});
