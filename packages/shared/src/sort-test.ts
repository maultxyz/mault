import {
  evaluateCondition,
  getAlphabetPassLabels,
  getCardValue,
  isOverrideBin,
} from "./evaluate-bin";
import { resolveScanBin } from "./scan-routing";
import { withCollectionCopies } from "./scan-rule-fields";
import { isRuleGroup } from "./interfaces/sort-bins.interface";
import type { SourceCard } from "./interfaces/card.interface";
import type { BinRuleGroup, FieldMeta } from "./interfaces/sort-bins.interface";
import type {
  SortTestExplanation,
  SortTestGroupCheck,
  SortTestInput,
  SortTestReason,
  SortTestReasonMessage,
} from "./interfaces/sort-test.interface";

export function checkRuleGroup(
  card: SourceCard,
  group: BinRuleGroup,
  fieldDefinitions: FieldMeta[],
): SortTestGroupCheck {
  const items = group.conditions.map((item) =>
    isRuleGroup(item)
      ? checkRuleGroup(card, item, fieldDefinitions)
      : {
          condition: item,
          passed: evaluateCondition(card, item, fieldDefinitions),
          cardValue: getCardValue(card, item.field, fieldDefinitions),
        },
  );
  const passed =
    items.length > 0 &&
    (group.combinator === "and"
      ? items.every((item) => item.passed)
      : items.some((item) => item.passed));
  return { group, passed, items };
}

export function explainSortTest({
  card: testedCard,
  binSet,
  configs,
  fieldDefinitions,
  collectionCopyCounter,
  isCardInCollection = false,
}: SortTestInput): SortTestExplanation {
  const card = collectionCopyCounter
    ? withCollectionCopies(
        testedCard,
        isCardInCollection
          ? collectionCopyCounter.countsFor(testedCard)
          : collectionCopyCounter.countsWithNewCopy(testedCard),
      )
    : testedCard;
  const decision = resolveScanBin(card, {
    binSet,
    configs,
    fieldDefinitions,
    binContents: [],
    countCardsInBin: () => 0,
    isBinFull: () => false,
    binRoom: () => Number.POSITIVE_INFINITY,
    createRuleId: () => "sort-test",
  });
  const bin = decision.bin;
  const binChecks = configs
    .filter((config) => config.rules.conditions.length > 0 && (config.isCatchAll || !config.isDisabled))
    .map((config) => {
      const check = checkRuleGroup(card, config.rules, fieldDefinitions);
      return {
        binNumber: config.binNumber,
        isCatchAll: !!config.isCatchAll,
        isOverride: isOverrideBin(config),
        matched: check.passed,
        check,
      };
    });
  const pickListMatch = decision.action === "route" ? decision.pickListMatch : null;
  const autoAssignTarget = decision.action === "route" ? decision.autoAssignTarget : null;
  const matchedChecks = binChecks.filter((binCheck) => binCheck.matched);
  const matchedOverride = matchedChecks.find((binCheck) => binCheck.isOverride);
  const matchedBinNumber =
    (matchedOverride ?? matchedChecks.find((binCheck) => !binCheck.isCatchAll))?.binNumber ?? null;

  let reason: SortTestReason;
  if (!bin) reason = "noBin";
  else if (pickListMatch) reason = "pickList";
  else if (autoAssignTarget) reason = "autoAssign";
  else if (binSet?.scanOnly) reason = "scanOnly";
  else if (binSet?.isChaosMode) reason = "chaos";
  else if (binSet?.isAlphabetMode) reason = "alphabet";
  else if (binSet?.isOrderSortMode) reason = "orderSort";
  else if (binSet?.isRepackMode) reason = "repack";
  else if (matchedBinNumber == null) reason = "noRuleMatched";
  else if (matchedBinNumber !== bin.binNumber) reason = "overflow";
  else if (bin.isCatchAll) reason = "catchAllRules";
  else if (matchedOverride) reason = "override";
  else reason = "rules";

  return {
    binNumber: bin?.binNumber ?? null,
    reason,
    matchedBinNumber,
    alphabetLetter:
      binSet?.isAlphabetMode && bin
        ? (getAlphabetPassLabels(configs, binSet.alphabetPass, binSet.alphabetPrefix).get(bin.binNumber) ?? null)
        : null,
    pickListEntryName: pickListMatch?.entry.name ?? null,
    binChecks,
  };
}

export function sortTestReasonMessage(explanation: SortTestExplanation): SortTestReasonMessage {
  const bin = explanation.binNumber ?? 0;
  switch (explanation.reason) {
    case "overflow":
      return { key: "overflow", values: { matched: explanation.matchedBinNumber ?? 0, bin } };
    case "pickList":
      return { key: "pickList", values: { name: explanation.pickListEntryName ?? "", bin } };
    case "alphabet":
      return explanation.alphabetLetter
        ? { key: "alphabet", values: { letter: explanation.alphabetLetter, bin } }
        : { key: "alphabetCatchAll", values: { bin } };
    default:
      return { key: explanation.reason, values: { bin } };
  }
}

export function sortTestCardValueText(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : null;
  return String(value);
}
