import {
  clampSorterVisibleScope,
  sorterVisibleScopeFromValue,
  sorterVisibleScopeValue,
} from "@/lib/sorter-model/sorter-visibility";
import type { SorterVisibleScope } from "@/lib/interfaces/sorter-model";
import { describe, expect, it } from "vitest";

describe("sorter visible scope", () => {
  it("round-trips every scope through its select value", () => {
    const scopes: SorterVisibleScope[] = [
      { kind: "all" },
      { kind: "module", module: 3 },
      { kind: "part" },
    ];
    for (const scope of scopes) {
      expect(sorterVisibleScopeFromValue(sorterVisibleScopeValue(scope))).toEqual(scope);
    }
  });

  it("falls back to the whole sorter for unknown values", () => {
    expect(sorterVisibleScopeFromValue("module:0")).toEqual({ kind: "all" });
    expect(sorterVisibleScopeFromValue("module:abc")).toEqual({ kind: "all" });
    expect(sorterVisibleScopeFromValue("something")).toEqual({ kind: "all" });
  });

  it("shows the whole sorter when the chosen module or part is gone", () => {
    expect(clampSorterVisibleScope({ kind: "module", module: 4 }, 3, true)).toEqual({ kind: "all" });
    expect(clampSorterVisibleScope({ kind: "part" }, 3, false)).toEqual({ kind: "all" });
    expect(clampSorterVisibleScope({ kind: "module", module: 2 }, 3, false)).toEqual({
      kind: "module",
      module: 2,
    });
  });
});
