import type { CardPrintingSetGroup } from "@/lib/interfaces/cards";
import type { PlayingCard } from "@magic-vault/shared";

export function groupPrintingsBySet(
  printings: PlayingCard[],
  currentPrintingId: string,
): CardPrintingSetGroup[] {
  const current = printings.find((printing) => printing.id === currentPrintingId);
  const ordered = current
    ? [current, ...printings.filter((printing) => printing.id !== currentPrintingId)]
    : printings;
  const groups = new Map<string, CardPrintingSetGroup>();
  for (const printing of ordered) {
    const setCode = printing.set.toUpperCase();
    const group = groups.get(setCode);
    if (group) {
      group.printings.push(printing);
    } else {
      groups.set(setCode, {
        setCode,
        setName: printing.setName || setCode,
        printings: [printing],
      });
    }
  }
  return [...groups.values()];
}
