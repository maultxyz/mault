import { usePresetPicker } from "@/features/bins/api/use-preset-picker";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";

const presets = [
  { guid: "colors", name: "By color", bins: [] },
  { guid: "numbers", name: "By number", bins: [] },
];
const state = {
  isConnected: true,
  counts: new Map<number, number>([[2, 12]]),
  activateSet: vi.fn(async () => true),
};

vi.mock("@/features/feature-flags/api/use-feature-flag", () => ({
  useFeatureFlag: () => false,
}));
vi.mock("@/features/bins/api/use-bin-configs", () => ({
  useBinConfigs: () => ({
    sets: presets,
    selectedSet: presets[0],
    activateSet: state.activateSet,
    isActivating: false,
    configs: [{ binNumber: 1 }, { binNumber: 2 }],
  }),
}));
vi.mock("@/features/bins/api/use-preset-workflows", () => ({
  usePresetWorkflows: () => ({ workflows: [], start: vi.fn(), isEntering: false }),
}));
vi.mock("@/features/bins/api/use-active-preset-workflow", () => ({
  useActivePresetWorkflow: () => ({ workflow: null, label: "" }),
}));
vi.mock("@/features/scanner/api/use-is-sorter-connected", () => ({
  useIsSorterConnected: () => state.isConnected,
}));
vi.mock("@/features/scanner/api/use-scanned-cards", () => ({
  useScannedCards: () => ({
    countCardsInBin: (binNumber: number) => state.counts.get(binNumber) ?? 0,
  }),
}));

function pickerAt(path: string) {
  return renderHook(() => usePresetPicker(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
    ),
  });
}

const byNumber = {
  kind: "preset" as const,
  guid: "numbers",
  name: "By number",
  preset: presets[1],
} as unknown as Parameters<ReturnType<typeof usePresetPicker>["choose"]>[0];

beforeEach(() => {
  state.isConnected = true;
  state.counts = new Map([[2, 12]]);
  state.activateSet.mockClear();
});

test("switching rules on the scanner with cards in a connected sorter asks to empty the bins first", () => {
  const { result } = pickerAt("/app");
  let waits = false;
  act(() => {
    waits = result.current.choose(byNumber);
  });
  expect(waits).toBe(true);
  expect(state.activateSet).not.toHaveBeenCalled();
  expect(result.current.pendingSwitch?.bins).toEqual([{ binNumber: 2, count: 12 }]);
  act(() => result.current.confirmSwitch());
  expect(state.activateSet).toHaveBeenCalledWith("numbers");
  expect(result.current.pendingSwitch).toBeNull();
});

test("cancelling keeps the current rules", () => {
  const { result } = pickerAt("/app/scan");
  act(() => {
    result.current.choose(byNumber);
  });
  act(() => result.current.cancelSwitch());
  expect(result.current.pendingSwitch).toBeNull();
  expect(state.activateSet).not.toHaveBeenCalled();
});

test("rules switch straight away off the scanner, without a sorter or with empty bins", () => {
  for (const setup of [
    () => ({ path: "/app/sorting-rules" }),
    () => {
      state.isConnected = false;
      return { path: "/app" };
    },
    () => {
      state.counts = new Map();
      return { path: "/app" };
    },
  ]) {
    state.isConnected = true;
    state.counts = new Map([[2, 12]]);
    state.activateSet.mockClear();
    const { path } = setup();
    const { result } = pickerAt(path);
    let waits = true;
    act(() => {
      waits = result.current.choose(byNumber);
    });
    expect(waits).toBe(false);
    expect(state.activateSet).toHaveBeenCalledWith("numbers");
  }
});
