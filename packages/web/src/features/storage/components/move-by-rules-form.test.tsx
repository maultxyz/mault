import { MoveByRulesForm } from "@/features/storage/components/move-by-rules-form";
import type { MoveByRulesFormProps } from "@/lib/interfaces/storage";
import type { BinRuleGroup, StorageLocation } from "@magic-vault/shared";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

const split = vi.hoisted(() => vi.fn());

vi.mock("@/features/storage/api/move-rule-split", () => ({
  splitCardsByMoveRules: split,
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
  useTranslation: () => ({ t: (key: string) => key }),
}));

const props = (): MoveByRulesFormProps => ({
  scanIds: ["a", "b", "c"],
  scope: { fieldDefinitions: [], cardLanguage: "en" },
  locations: [
    { guid: "box", name: "Box" },
    { guid: "binder", name: "Binder" },
  ] as StorageLocation[],
  showLocations: true,
  collections: [],
  isMoving: false,
  onMove: vi.fn(async () => true),
  onMovedByRules: vi.fn(),
  onClose: vi.fn(),
});

async function checkCards() {
  fireEvent.click(screen.getByText("fill conditions"));
  fireEvent.change(screen.getByLabelText("moveDialog.targetLabel"), {
    target: { value: "box" },
  });
  fireEvent.change(screen.getByLabelText("moveRules.everythingElse"), {
    target: { value: "binder" },
  });
  fireEvent.click(screen.getByText("moveRules.check"));
  await screen.findByText("moveRules.moveCount");
}

beforeEach(() => {
  split.mockReset();
  split.mockResolvedValue({
    success: true,
    data: { scanIdsByRule: [["a"]], unmatchedScanIds: ["b", "c"] },
  });
});

test("an unfinished rule isn't checked", async () => {
  render(<MoveByRulesForm {...props()} />);
  fireEvent.click(screen.getByText("moveRules.check"));
  expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
  expect(split).not.toHaveBeenCalled();
});

test("nothing moves until the plan is confirmed, then each destination gets its cards", async () => {
  const formProps = props();
  render(<MoveByRulesForm {...formProps} />);
  await checkCards();
  expect(formProps.onMove).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText("moveRules.moveCount"));
  await waitFor(() => expect(formProps.onClose).toHaveBeenCalled());
  expect(formProps.onMove).toHaveBeenNthCalledWith(1, "box", ["a"]);
  expect(formProps.onMove).toHaveBeenNthCalledWith(2, "binder", ["b", "c"]);
  expect(formProps.onMovedByRules).toHaveBeenCalledWith(["a", "b", "c"]);
});

test("a failed destination stays listed and only moved cards are deselected", async () => {
  const formProps = props();
  formProps.onMove = vi.fn(async (target: string) => target === "box");
  render(<MoveByRulesForm {...formProps} />);
  await checkCards();
  fireEvent.click(screen.getByText("moveRules.moveCount"));
  await waitFor(() =>
    expect(formProps.onMovedByRules).toHaveBeenCalledWith(["a"]),
  );
  expect(formProps.onClose).not.toHaveBeenCalled();
  expect(screen.queryByText("Box")).toBeNull();
  expect(screen.getByText("Binder")).toBeTruthy();
});
