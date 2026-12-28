import { LIST_ICON_GROUP_PREFIX, type PrintingMarkGroups } from "@magic-vault/shared";
import { PRINTING_MARK_GROUP_KEY_WITHOUT_REFERENCE } from "../constants/printing-marks";
import type { CardSearchAdapter } from "../interfaces/card-search";
import type { PrintingMarkCandidate, PrintingMarkPrinting } from "../interfaces/printing-marks";

export function hasListIconGroup(groups: PrintingMarkGroups | null): boolean {
  return !!groups?.listIcon?.startsWith(LIST_ICON_GROUP_PREFIX);
}

export function withOriginalSetSymbols(
  printings: PrintingMarkPrinting[],
  printedCollectorLine: CardSearchAdapter["printedCollectorLine"],
): PrintingMarkCandidate[] {
  return printings.map(({ cardId, groups, setCode, collectorNumber }) => {
    if (!groups || !hasListIconGroup(groups)) return { cardId, groups };
    const printedLine = printedCollectorLine?.(setCode, collectorNumber);
    const original =
      printedLine &&
      printings.find(
        (printing) =>
          printing.setCode.toLowerCase() === printedLine.setCode.toLowerCase() &&
          printing.collectorNumber === printedLine.collectorNumber,
      );
    return {
      cardId,
      groups: {
        ...groups,
        setSymbol: original?.groups?.setSymbol ?? PRINTING_MARK_GROUP_KEY_WITHOUT_REFERENCE,
      },
    };
  });
}
