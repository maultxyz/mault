import {
  SORTER_VISIBILITY_ALL_VALUE,
  SORTER_VISIBILITY_MODULE_VALUE_PREFIX,
  SORTER_VISIBILITY_PART_VALUE,
} from "@/lib/constants/sorter-visibility";
import type { SorterVisibleScope } from "@/lib/interfaces/sorter-model";

export function sorterVisibleScopeValue(scope: SorterVisibleScope): string {
  if (scope.kind === "module") return `${SORTER_VISIBILITY_MODULE_VALUE_PREFIX}${scope.module}`;
  return scope.kind === "part" ? SORTER_VISIBILITY_PART_VALUE : SORTER_VISIBILITY_ALL_VALUE;
}

export function sorterVisibleScopeFromValue(value: string): SorterVisibleScope {
  if (value === SORTER_VISIBILITY_PART_VALUE) return { kind: "part" };
  if (value.startsWith(SORTER_VISIBILITY_MODULE_VALUE_PREFIX)) {
    const module = Number(value.slice(SORTER_VISIBILITY_MODULE_VALUE_PREFIX.length));
    if (Number.isInteger(module) && module >= 1) return { kind: "module", module };
  }
  return { kind: "all" };
}

export function clampSorterVisibleScope(
  scope: SorterVisibleScope,
  moduleCount: number,
  hasSelectedPart: boolean,
): SorterVisibleScope {
  if (scope.kind === "module" && scope.module > moduleCount) return { kind: "all" };
  if (scope.kind === "part" && !hasSelectedPart) return { kind: "all" };
  return scope;
}
