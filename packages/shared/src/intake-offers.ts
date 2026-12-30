import { buylistOfferFor, creditOfferFor, isBelowBuylistMinimum, roundCurrency, spreadTotal } from "./business";
import type { BuylistConfig, IntakeLot, IntakeLotCard, IntakeLotReceipt, IntakePayoutMethod, IntakeReceiptLine } from "./interfaces/business.interface";

const INTAKE_REFERENCE_LENGTH = 8;

export function intakeReference(lotGuid: string): string {
  return lotGuid.slice(0, INTAKE_REFERENCE_LENGTH).toUpperCase();
}

export function intakeReferenceSearch(search: string): string | null {
  const reference = search.trim().replace(/^r[eé]f\.?\s*:?\s*/i, "").replace(/^#/, "").toLowerCase();
  return /^[0-9a-f]{4,8}$/.test(reference) ? reference : null;
}

function intakeCardCopyLine(card: IntakeLotCard): IntakeReceiptLine {
  return {
    key: card.scanId,
    name: card.card.name,
    setCode: card.card.set,
    collectorNumber: card.card.collectorNumber,
    isFoil: card.isFoil,
    condition: card.condition,
    offer: card.offer,
    acquisitionCost: card.acquisitionCost,
  };
}

export function intakeReceiptLines(receipt: Pick<IntakeLotReceipt, "cards" | "goneCards">): IntakeReceiptLine[] {
  return [
    ...receipt.cards.map(intakeCardCopyLine),
    ...(receipt.goneCards ?? []).map((card) => ({
      key: card.key,
      name: card.cardName,
      setCode: card.setCode,
      collectorNumber: card.collectorNumber,
      isFoil: card.isFoil,
      condition: card.condition,
      offer: null,
      acquisitionCost: card.acquisitionCost,
    })),
  ];
}

export function intakeCreditBonus(
  receipt: Pick<IntakeLotReceipt, "cards" | "goneCards" | "payoutMethod" | "cashOffer" | "paidTotal">,
): number | null {
  const { cashOffer, paidTotal } = receipt;
  if (receipt.payoutMethod !== "credit" || cashOffer == null || paidTotal == null) return null;
  const linesTotal = intakeReceiptLines(receipt).reduce((sum, line) => sum + (line.acquisitionCost ?? 0), 0);
  const isBonusInCosts = Math.abs(linesTotal - paidTotal) <= Math.abs(linesTotal - cashOffer);
  return isBonusInCosts ? null : roundCurrency(paidTotal - cashOffer);
}

export function acceptedIntakeCardCosts(input: {
  cards: Pick<IntakeLotCard, "offer" | "marketPrice">[];
  usesOffers: boolean;
  totalOverride: number | null;
  payoutMethod: IntakePayoutMethod;
  paidTotal: number;
}): number[] {
  const offers = input.cards.map((card) => card.offer ?? 0);
  if (input.totalOverride === null) {
    return input.payoutMethod === "credit" ? spreadTotal(offers, input.paidTotal) : offers;
  }
  return spreadTotal(
    input.cards.map((card) => (input.usesOffers ? card.offer || card.marketPrice || 0 : card.marketPrice || 0)),
    input.paidTotal,
  );
}

export function intakeCardWithOffer(
  card: IntakeLotCard,
  manualOffer: number | null,
  buylist: BuylistConfig,
): IntakeLotCard {
  return {
    ...card,
    offer: manualOffer ?? buylistOfferFor(card.marketPrice, buylist),
    hasManualOffer: manualOffer !== null,
    belowMinimum: manualOffer === null && isBelowBuylistMinimum(card.marketPrice, buylist),
  };
}

export function intakeLotWithCardChanges<T extends Pick<IntakeLot, "cardCount" | "marketTotal" | "cashOffer" | "creditOffer">>(
  lot: T,
  change: { removedCards?: Pick<IntakeLotCard, "marketPrice" | "offer">[]; offerDelta?: number },
  buylist: BuylistConfig,
): T {
  const removedCards = change.removedCards ?? [];
  const removedMarket = removedCards.reduce((sum, card) => sum + (card.marketPrice ?? 0), 0);
  const removedOffers = removedCards.reduce((sum, card) => sum + (card.offer ?? 0), 0);
  const cashOffer =
    lot.cashOffer === null
      ? null
      : Math.max(0, roundCurrency(lot.cashOffer + (change.offerDelta ?? 0) - removedOffers));
  return {
    ...lot,
    cardCount: Math.max(0, lot.cardCount - removedCards.length),
    marketTotal: lot.marketTotal === null ? null : Math.max(0, roundCurrency(lot.marketTotal - removedMarket)),
    cashOffer,
    creditOffer: lot.creditOffer === null || cashOffer === null ? lot.creditOffer : creditOfferFor(cashOffer, buylist),
  };
}
