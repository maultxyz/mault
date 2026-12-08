export const SCAN_ROUTE_REASON_KINDS = [
  "rule",
  "override",
  "nextMatch",
  "overflowFull",
  "overflowCopyLimit",
  "copyLimit",
  "noRuleMatched",
  "lowMatch",
  "pickList",
  "autoAssign",
  "chaos",
  "alphabet",
  "orderSort",
  "orderSortNotOnList",
  "orderSortAllCopiesScanned",
  "repack",
  "scanOnly",
  "earlyRoute",
] as const;

export const SCAN_ROUTE_REASON_KINDS_WITH_SOURCE_BIN = [
  "nextMatch",
  "overflowFull",
  "overflowCopyLimit",
  "copyLimit",
] as const;

export const SCAN_ROUTE_REASON_PICK_LIST_NAME_MAX_LENGTH = 200;
