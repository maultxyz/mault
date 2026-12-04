import { PassTabs } from "@/features/bins/components/pass-tabs";
import type { PresetWorkflow } from "@magic-vault/shared";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, test, vi } from "vitest";

const presets = [
  { guid: "p1", name: "By color", bins: [] },
  { guid: "p2", name: "By color, pass 2", bins: [] },
  { guid: "p3", name: "Other", bins: [] },
];
const state: { workflows: PresetWorkflow[]; addPass: ReturnType<typeof vi.fn> } = {
  workflows: [],
  addPass: vi.fn(async () => "p2"),
};

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => true,
}));
vi.mock("@/features/bins/api/use-bin-configs", () => ({
  useBinConfigs: () => ({
    sets: presets,
    selectedSet: presets[0],
    isBinFormDirty: false,
  }),
}));
vi.mock("@/features/bins/api/use-preset-workflows", () => ({
  usePresetWorkflows: () => ({
    workflows: state.workflows,
    addPass: state.addPass,
    start: vi.fn(),
    enterStep: vi.fn(),
    saveStages: vi.fn(),
    isSaving: false,
    isEntering: false,
  }),
}));

window.matchMedia = ((query: string) => ({
  matches: false,
  media: query,
  addEventListener() {},
  removeEventListener() {},
})) as never;

test("a preset without passes offers to sort again and adds a pass", async () => {
  state.workflows = [];
  render(
    <MemoryRouter>
      <PassTabs />
    </MemoryRouter>,
  );
  expect(screen.getByText("passes.introSingle")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /passes\.add$/ }));
  fireEvent.click(await screen.findByRole("button", { name: "passes.addConfirm" }));
  await vi.waitFor(() => expect(state.addPass).toHaveBeenCalled());
  expect(state.addPass.mock.calls[0][0]).toMatchObject({
    presetGuid: "p1",
    source: "empty",
  });
});

test("a preset with passes shows one tab per pass and marks the running one", () => {
  state.workflows = [
    {
      guid: "w",
      name: "By color",
      gameGuid: null,
      isActive: true,
      activeStepGuid: "s1",
      steps: [
        { guid: "s1", position: 0, presetGuid: "p1", isResortMode: false },
        { guid: "s2", position: 1, presetGuid: "p2", isResortMode: true },
      ],
    },
  ];
  render(
    <MemoryRouter>
      <PassTabs />
    </MemoryRouter>,
  );
  expect(screen.getAllByRole("link")).toHaveLength(2);
  expect(screen.getByText("passes.running")).toBeTruthy();
  expect(screen.getByRole("button", { name: /passes\.manage/ })).toBeTruthy();
});
