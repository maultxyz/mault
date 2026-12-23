import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_PRICE_WARNING_SETTINGS,
  mergeSellPriceConfigUpdate,
  priceWarningSettingsSchema,
  priceWarningsReviewedSchema,
  toSellPriceConfig,
} from "@magic-vault/shared";
import { buildPushNotificationText } from "../src/lib/push-notifications/messages";

const SETTINGS = { isEnabled: true, percent: 15, amount: 5, minPrice: 2, holdsLargeChanges: false };

test("price warnings need a limit only while they are on", () => {
  const withoutLimits = { ...SETTINGS, percent: null, amount: null };
  assert.equal(priceWarningSettingsSchema.safeParse(withoutLimits).success, false);
  assert.equal(priceWarningSettingsSchema.safeParse({ ...withoutLimits, isEnabled: false }).success, true);
  assert.equal(priceWarningSettingsSchema.safeParse({ ...SETTINGS, amount: null }).success, true);
});

test("missing or invalid stored settings leave price warnings off", () => {
  assert.deepEqual(toSellPriceConfig({}).priceWarnings, DEFAULT_PRICE_WARNING_SETTINGS);
  assert.deepEqual(
    toSellPriceConfig({ priceWarnings: { ...SETTINGS, percent: -5 } }).priceWarnings,
    DEFAULT_PRICE_WARNING_SETTINGS,
  );
});

test("saving from an app without price warnings keeps the stored settings", () => {
  const stored = toSellPriceConfig({ priceWarnings: SETTINGS });
  const fromOldApp = mergeSellPriceConfigUpdate(stored, { rules: [] }, new Date());
  assert.deepEqual(fromOldApp.priceWarnings, SETTINGS);
  const switchedOff = mergeSellPriceConfigUpdate(
    stored,
    { priceWarnings: { ...SETTINGS, isEnabled: false } },
    new Date(),
  );
  assert.equal(switchedOff.priceWarnings.isEnabled, false);
  assert.equal(switchedOff.rulesUpdatedAt, stored.rulesUpdatedAt);
});

test("warnings are reviewed by card or up to a time", () => {
  assert.equal(priceWarningsReviewedSchema.safeParse({ warnedUpTo: "2026-12-23T10:00:00.123Z" }).success, true);
  assert.equal(priceWarningsReviewedSchema.safeParse({ scanIds: [] }).success, false);
  assert.equal(priceWarningsReviewedSchema.safeParse({}).success, false);
});

test("price warning pushes count the cards", () => {
  assert.equal(
    buildPushNotificationText({ type: "priceWarnings", cardCount: 3 }, "en").body,
    "3 cards changed in price by more than your limit.",
  );
  assert.equal(
    buildPushNotificationText({ type: "priceWarnings", cardCount: 1 }, "fr").body,
    "Le prix de 1 carte a varié au-delà de votre limite.",
  );
});
