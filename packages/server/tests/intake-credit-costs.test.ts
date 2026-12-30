import {
  acceptedIntakeCardCosts,
  creditOfferFor,
  DEFAULT_BUYLIST_CONFIG,
  intakeCreditBonus,
  type IntakeLotReceipt,
} from "@magic-vault/shared";
import assert from "node:assert/strict";
import { test } from "node:test";

const BUYLIST = { ...DEFAULT_BUYLIST_CONFIG, creditBonusPercent: 25 };
const CARDS = [
  { offer: 10, marketPrice: 20 },
  { offer: 3.33, marketPrice: 6 },
  { offer: 0, marketPrice: 0.1 },
];
const CASH_OFFER = 13.33;
const CREDIT_TOTAL = creditOfferFor(CASH_OFFER, BUYLIST);

const total = (costs: number[]) => Math.round(costs.reduce((sum, cost) => sum + cost, 0) * 100) / 100;

function receipt(costs: number[], overrides: Partial<IntakeLotReceipt> = {}) {
  return {
    cards: costs.map((acquisitionCost, index) => ({
      scanId: `scan-${index}`,
      card: { name: `Card ${index}` },
      acquisitionCost,
    })),
    payoutMethod: "credit",
    cashOffer: CASH_OFFER,
    paidTotal: CREDIT_TOTAL,
    ...overrides,
  } as unknown as IntakeLotReceipt;
}

test("cash intakes keep each card's own offer as its cost", () => {
  const costs = acceptedIntakeCardCosts({
    cards: CARDS,
    usesOffers: true,
    totalOverride: null,
    payoutMethod: "cash",
    paidTotal: CASH_OFFER,
  });
  assert.deepEqual(costs, [10, 3.33, 0]);
});

test("store credit intakes record the credit given, and cards without an offer still cost nothing", () => {
  const costs = acceptedIntakeCardCosts({
    cards: CARDS,
    usesOffers: true,
    totalOverride: null,
    payoutMethod: "credit",
    paidTotal: CREDIT_TOTAL,
  });
  assert.equal(total(costs), CREDIT_TOTAL);
  assert.equal(costs[0], 12.5);
  assert.equal(costs[2], 0);
});

test("a changed cash amount paid as store credit is spread including the bonus", () => {
  const paidTotal = creditOfferFor(20, BUYLIST);
  const costs = acceptedIntakeCardCosts({
    cards: CARDS,
    usesOffers: true,
    totalOverride: 20,
    payoutMethod: "credit",
    paidTotal,
  });
  assert.equal(total(costs), 25);
});

test("receipts list the bonus only when the card costs leave it out", () => {
  assert.equal(intakeCreditBonus(receipt([10, 3.33, 0])), Math.round((CREDIT_TOTAL - CASH_OFFER) * 100) / 100);
  assert.equal(intakeCreditBonus(receipt([12.5, 4.16, 0])), null);
  assert.equal(intakeCreditBonus(receipt([10, 3.33, 0], { payoutMethod: "cash", paidTotal: CASH_OFFER })), null);
});
