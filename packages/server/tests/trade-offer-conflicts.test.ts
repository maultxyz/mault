import assert from "node:assert/strict";
import { test } from "node:test";
import {
  tradeOffersBlockedByAcceptedOffer,
  tradeOffersWantingSameCards,
  unavailableTradeOffers,
  type TradeOffer,
} from "@magic-vault/shared";
import { pendingTradeOfferWantedScanIds } from "../src/lib/trade-offers";

const cards = (...scanIds: string[]) => scanIds.map((scanId) => ({ scanId }));
const offer = (guid: string, scanIds: string[], extra: object = {}) =>
  ({ guid, status: "pending", wanted: cards(...scanIds), ...extra }) as unknown as TradeOffer;
const guids = (offers: TradeOffer[]) => offers.map(({ guid }) => guid);

test("only other pending offers sharing a card compete", () => {
  const reviewed = offer("a", ["1", "2"]);
  const offers = [
    reviewed,
    offer("b", ["2", "3"]),
    offer("c", ["4"]),
    offer("d", ["1"], { status: "declined" }),
    offer("e", ["1"], { counter: { wanted: cards("9") } }),
    offer("f", ["9"], { counter: { wanted: cards("1") } }),
  ];
  assert.deepEqual(guids(tradeOffersWantingSameCards(reviewed, offers)), ["b", "f"]);
});

test("an accepted offer blocks only overlapping offers whose cards are unavailable", () => {
  const offers = [
    offer("accepted", ["1", "2"], { status: "accepted" }),
    offer("blocked", ["1"], { unavailableWantedScanIds: ["1"] }),
    offer("still-free", ["2"], { unavailableWantedScanIds: [] }),
    offer("unrelated", ["7"], { unavailableWantedScanIds: ["7"] }),
  ];
  assert.deepEqual(guids(tradeOffersBlockedByAcceptedOffer("accepted", offers)), ["blocked"]);
  assert.deepEqual(guids(unavailableTradeOffers(offers)), ["blocked", "unrelated"]);
  assert.deepEqual(tradeOffersBlockedByAcceptedOffer("missing", offers), []);
});

test("offers without the field are never reported as unavailable", () => {
  assert.deepEqual(unavailableTradeOffers([offer("a", ["1"])]), []);
});

test("a countered offer is checked against the counter's cards", () => {
  const row = { wantedCards: cards("1"), counterWantedCards: cards("2"), counteredAt: null };
  assert.deepEqual(pendingTradeOfferWantedScanIds(row as never), ["1"]);
  assert.deepEqual(pendingTradeOfferWantedScanIds({ ...row, counteredAt: new Date() } as never), ["2"]);
});
