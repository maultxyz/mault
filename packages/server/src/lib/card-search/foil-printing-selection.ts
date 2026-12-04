import type { PlayingCard } from "@magic-vault/shared";
import type { FoilPrintingVariants } from "../interfaces/card-search";
import type {
  FoilPrintingCandidate,
  FoilPrintingGroup,
  FoilPrintingSelection,
} from "../interfaces/foil-printings";

export function foilPrintingGroupKey({ lang, name, setCode }: FoilPrintingGroup): string {
  return `${lang}\u0000${name}\u0000${setCode}`;
}

export function cardsNeedingFoilPrinting<TCard extends PlayingCard>(
  variants: FoilPrintingVariants,
  cards: TCard[],
  foilType: string | null,
): TCard[] {
  return cards.filter((card) => !variants.matchesFoilType(card, foilType));
}

export function selectFoilPrintings(
  variants: FoilPrintingVariants,
  cards: PlayingCard[],
  foilType: string | null,
  groupByCardId: Map<string, FoilPrintingGroup>,
  candidatesByGroupKey: Map<string, FoilPrintingCandidate[]>,
): (FoilPrintingSelection | null)[] {
  return cards.map((card) => {
    if (variants.matchesFoilType(card, foilType)) return null;
    const group = groupByCardId.get(card.id);
    if (!group) return null;
    const candidate = candidatesByGroupKey
      .get(foilPrintingGroupKey(group))
      ?.find(
        (entry) =>
          entry.cardId !== card.id &&
          !!entry.card &&
          variants.isSameArtwork(card, entry.card) &&
          variants.matchesFoilType(entry.card, foilType),
      );
    return candidate?.card ? { printing: candidate.card, lang: group.lang } : null;
  });
}
