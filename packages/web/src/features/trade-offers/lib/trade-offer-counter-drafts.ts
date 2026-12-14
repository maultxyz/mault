import type { InPersonGivenCardDraft, OfferedCardDraft } from "@/lib/interfaces/trade-offers";
import type { TradeOffer } from "@magic-vault/shared";

export function counterGivenCardDrafts(offer: TradeOffer, foilLabel: string): InPersonGivenCardDraft[] {
  return offer.wanted.map((card) => ({
    scanId: card.scanId,
    name: card.name,
    subtitle: [
      card.setName || card.setCode.toUpperCase(),
      card.collectorNumber ? `#${card.collectorNumber}` : null,
      card.isFoil ? foilLabel : null,
    ]
      .filter(Boolean)
      .join(" · "),
    imageUrl: card.imageUrl,
  }));
}

export function counterReceivedCardDrafts(offer: TradeOffer): OfferedCardDraft[] {
  return offer.offered.map((card) => ({
    option: {
      gameKey: card.gameKey,
      lang: card.lang,
      cardId: card.cardId,
      name: card.name,
      setCode: card.setCode,
      setName: card.setName,
      collectorNumber: card.collectorNumber,
      imageUrl: card.imageUrl,
    },
    quantity: card.quantity,
    condition: card.condition,
    isFoil: card.isFoil,
  }));
}
