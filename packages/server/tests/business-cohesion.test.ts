import assert from "node:assert/strict";
import { test } from "node:test";
import {
  intakeAcceptTotalOverride,
  isTradeOfferAwaitingPick,
  isSaleChannel,
  isSalesChannel,
  isSoldSalesChannel,
  SALES_CHANNEL_COLORS,
  tradeOfferAcceptMode,
} from "@magic-vault/shared";

test("an unchanged intake total keeps each card's own offer on every device", () => {
  assert.equal(intakeAcceptTotalOverride({ isOpenedProduct: false, totalPaid: 12.5, offeredTotal: 12.5 }), null);
  assert.equal(intakeAcceptTotalOverride({ isOpenedProduct: false, totalPaid: 12.501, offeredTotal: 12.5 }), null);
  assert.equal(intakeAcceptTotalOverride({ isOpenedProduct: false, totalPaid: 10, offeredTotal: 12.5 }), 10);
  assert.equal(intakeAcceptTotalOverride({ isOpenedProduct: false, totalPaid: null, offeredTotal: 12.5 }), null);
});

test("opened product always sends what was paid", () => {
  assert.equal(intakeAcceptTotalOverride({ isOpenedProduct: true, totalPaid: 40, offeredTotal: 40 }), 40);
  assert.equal(intakeAcceptTotalOverride({ isOpenedProduct: true, totalPaid: Number.NaN, offeredTotal: null }), null);
});

test("trades are a sale source and a channel in the mix but never a pick channel", () => {
  assert.equal(isSaleChannel("trade"), true);
  assert.equal(isSaleChannel("inStore"), false);
  assert.equal(isSoldSalesChannel("trade"), true);
  assert.equal(isSoldSalesChannel("tcgplayer"), true);
  assert.equal(isSalesChannel("trade"), false);
  assert.ok(SALES_CHANNEL_COLORS.trade);
});

test("a trade with an open pick still counts as open", () => {
  const accepted = { status: "accepted" as const, remainingPickScanIds: null };
  assert.equal(isTradeOfferAwaitingPick({ ...accepted, pick: { guid: "p", status: "open" } }), true);
  assert.equal(isTradeOfferAwaitingPick({ ...accepted, pick: { guid: "p", status: "fulfilled" } }), false);
  assert.equal(isTradeOfferAwaitingPick({ ...accepted, remainingPickScanIds: ["a"] }), true);
  assert.equal(isTradeOfferAwaitingPick(accepted), false);
});

test("business orgs choose a pick, other orgs remove traded cards at once", () => {
  assert.equal(tradeOfferAcceptMode({ tradePicksEnabled: true, hasBusinessTools: true }), "askForPick");
  assert.equal(tradeOfferAcceptMode({ tradePicksEnabled: true, hasBusinessTools: false }), "removeNow");
  assert.equal(tradeOfferAcceptMode({ tradePicksEnabled: false, hasBusinessTools: true }), "pickList");
  assert.equal(tradeOfferAcceptMode({ tradePicksEnabled: false, hasBusinessTools: false }), "pickList");
});
