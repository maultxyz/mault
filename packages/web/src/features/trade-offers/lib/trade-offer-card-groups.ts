import type { TradeOfferCardOption } from "@magic-vault/shared";

export function tradeOfferCardOptionKey(option: TradeOfferCardOption): string {
  return `${option.gameKey}-${option.lang}-${option.cardId}`;
}

export function tradeOfferCardOptionSetLine(option: TradeOfferCardOption): string {
  return [option.setName || option.setCode.toUpperCase(), option.collectorNumber ? `#${option.collectorNumber}` : null]
    .filter(Boolean)
    .join(" · ");
}
