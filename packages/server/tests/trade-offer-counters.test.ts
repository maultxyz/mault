import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTradeOfferCounterRequest,
  canCounterTradeOffer,
  canCreateTradeOfferCounters,
  isTradeOfferCountered,
  tradeOfferCounterRemovesWantedCardsWhenPicked,
  tradeOfferCounterRequestSchema,
} from "@magic-vault/shared";
import { toOutgoingTradeOffer, toTradeOfferCounterTerms } from "../src/lib/guest-trade-offers";
import type { TradeOfferRow } from "../src/lib/interfaces/trade-offers";

const counterTerms = {
  wanted: [],
  offered: [],
  offeredCash: null,
  givenCash: null,
  note: null,
  counteredAt: "2026-12-14T10:00:00.000Z",
};

const baseRow = {
  id: 1,
  guid: "11111111-1111-4111-8111-111111111111",
  orgId: "org-1",
  linkKind: "collection",
  collectionId: 4,
  storageLocationId: null,
  shopCatalogId: null,
  guestName: "Alex",
  guestContact: "alex@example.test",
  guestNote: null,
  guestKeyHash: "hash",
  guestUserId: "user-1",
  wantedCards: [],
  offeredCards: [],
  offeredCashAmount: null,
  offeredCashCurrency: null,
  givenCashAmount: null,
  givenCashCurrency: null,
  status: "pending",
  respondedAt: null,
  respondedByUserId: null,
  remainingPickScanIds: null,
  fulfilmentOrderId: null,
  statusMessagedAt: null,
  offeredCardsAddedAt: null,
  counterWantedCards: null,
  counterOfferedCards: null,
  counterOfferedCashAmount: null,
  counterOfferedCashCurrency: null,
  counterGivenCashAmount: null,
  counterGivenCashCurrency: null,
  counterNote: null,
  counterRemovesWantedCardsWhenPicked: false,
  counterCreatesPick: false,
  counterPickName: null,
  counteredAt: null,
  counteredByUserId: null,
  declineAlertSeenAt: null,
  createdAt: new Date("2026-12-13T10:00:00.000Z"),
} satisfies TradeOfferRow;

test("only pending offers from signed-in senders without a counter can be countered", () => {
  const offer = { status: "pending" as const, isFromAccount: true, linkKind: "collection" as const, counter: null };
  assert.equal(canCounterTradeOffer(offer), true);
  assert.equal(canCounterTradeOffer({ ...offer, isFromAccount: false }), false);
  assert.equal(canCounterTradeOffer({ ...offer, linkKind: "inPerson" }), false);
  assert.equal(canCounterTradeOffer({ ...offer, status: "accepted" }), false);
  assert.equal(canCounterTradeOffer({ ...offer, counter: { ...counterTerms, wantedPrices: [], wantedPlacements: [], offeredPrices: [], wantedValue: 0, offeredValue: 0 } }), false);
  assert.equal(isTradeOfferCountered({ status: "pending", counter: counterTerms }), true);
  assert.equal(isTradeOfferCountered({ status: "declined", counter: counterTerms }), false);
});

test("a counter request needs something to trade and cash in one direction only", () => {
  assert.equal(tradeOfferCounterRequestSchema.safeParse({ wantedScanIds: [], offered: [] }).success, false);
  assert.equal(
    tradeOfferCounterRequestSchema.safeParse({ wantedScanIds: [], offered: [], offeredCashAmount: 5 }).success,
    true,
  );
  assert.equal(
    tradeOfferCounterRequestSchema.safeParse({
      wantedScanIds: [],
      offered: [],
      offeredCashAmount: 5,
      givenCashAmount: 2,
    }).success,
    false,
  );
});

test("senders see counter terms only while the offer is pending and countered", () => {
  assert.equal(toTradeOfferCounterTerms(baseRow), null);
  assert.equal("counter" in toOutgoingTradeOffer(baseRow, "Shop"), false);
  const countered = {
    ...baseRow,
    counterWantedCards: [],
    counterOfferedCards: [],
    counterOfferedCashAmount: 5,
    counterOfferedCashCurrency: "USD",
    counterNote: "Add five dollars",
    counteredAt: new Date("2026-12-14T10:00:00.000Z"),
    counteredByUserId: "owner-1",
  };
  assert.deepEqual(toOutgoingTradeOffer(countered, "Shop").counter, {
    ...counterTerms,
    offeredCash: { amount: 5, currency: "USD" },
    note: "Add five dollars",
  });
  assert.equal("counter" in toOutgoingTradeOffer({ ...countered, status: "declined" }, "Shop"), false);
});

test("phones create counter offers only while the mobile shop tools flag is on too", () => {
  assert.equal(canCreateTradeOfferCounters({ tradeCounterOffers: true, mobileShopTools: false, isPhone: false }), true);
  assert.equal(canCreateTradeOfferCounters({ tradeCounterOffers: true, mobileShopTools: false, isPhone: true }), false);
  assert.equal(canCreateTradeOfferCounters({ tradeCounterOffers: true, mobileShopTools: true, isPhone: true }), true);
  assert.equal(canCreateTradeOfferCounters({ tradeCounterOffers: false, mobileShopTools: true, isPhone: true }), false);
});

test("the counter request carries cash in the chosen direction and the pick choice", () => {
  const quote = { wantedScanIds: ["11111111-1111-4111-8111-111111111111"], offered: [] };
  const received = buildTradeOfferCounterRequest({
    quote,
    cash: "5,50",
    cashDirection: "received",
    note: "",
    removeWantedCardsWhenPicked: tradeOfferCounterRemovesWantedCardsWhenPicked("askForPick", "pick"),
    pickName: "Trade with Alex",
  });
  assert.deepEqual(received, { ...quote, offeredCashAmount: 5.5, removeWantedCardsWhenPicked: true, pickName: "Trade with Alex" });
  assert.equal(tradeOfferCounterRequestSchema.safeParse(received).success, true);
  const given = buildTradeOfferCounterRequest({
    quote,
    cash: "2",
    cashDirection: "given",
    note: "Thanks",
    removeWantedCardsWhenPicked: tradeOfferCounterRemovesWantedCardsWhenPicked("removeNow", "pick"),
    pickName: "Trade with Alex",
  });
  assert.deepEqual(given, { ...quote, givenCashAmount: 2, note: "Thanks", removeWantedCardsWhenPicked: false, pickName: "Trade with Alex" });
  assert.equal(tradeOfferCounterRemovesWantedCardsWhenPicked("pickList", "removeNow"), true);
  assert.equal(tradeOfferCounterRemovesWantedCardsWhenPicked("askForPick", "removeNow"), false);
});
