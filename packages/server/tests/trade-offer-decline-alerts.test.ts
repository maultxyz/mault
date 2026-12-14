import assert from "node:assert/strict";
import { test } from "node:test";
import { toOutgoingTradeOffer } from "../src/lib/guest-trade-offers";
import type { TradeOfferRow } from "../src/lib/interfaces/trade-offers";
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


test("declined offers alert their sender until seen, only where the flag is on", () => {
  const declined = { ...baseRow, status: "declined", respondedAt: new Date("2026-12-14T10:00:00.000Z") };
  assert.equal(toOutgoingTradeOffer(declined, "Shop", true).hasUnseenDecline, true);
  assert.equal(
    toOutgoingTradeOffer({ ...declined, declineAlertSeenAt: new Date("2026-12-14T11:00:00.000Z") }, "Shop", true)
      .hasUnseenDecline,
    false,
  );
  assert.equal(toOutgoingTradeOffer(baseRow, "Shop", true).hasUnseenDecline, false);
  assert.equal("hasUnseenDecline" in toOutgoingTradeOffer(declined, "Shop"), false);
});
