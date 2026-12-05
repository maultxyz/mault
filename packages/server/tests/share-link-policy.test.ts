import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SHARE_LINK_LENGTHS, type ShareLinkLengths } from "@magic-vault/shared";
import { ONE_MINUTE_MS } from "../src/lib/constants/timing";
import {
  cappedShareLinkLifetime,
  parseShareLinkExpiryDays,
  parseShareLinkExpiryHours,
  shareLinkExpiresInMinutes,
  shareLinkMaxMinutes,
} from "../src/lib/share-link-policy";

const HOUR_CHOICE_LENGTHS: ShareLinkLengths = {
  tradeLinkHourOptions: [1, 6, 24],
  restrictedShareLinkHourOptions: [1, 3],
  monitorLinkExpiryDays: [7],
};

const CUSTOM_LENGTHS: ShareLinkLengths = {
  tradeLinkHourOptions: [24],
  restrictedShareLinkHourOptions: [3],
  monitorLinkExpiryDays: [2, 14],
};

test("monitor links last the requested days only on plans with long links", () => {
  assert.equal(shareLinkExpiresInMinutes("view", false, { days: 30, hours: null }, DEFAULT_SHARE_LINK_LENGTHS), 60);
  assert.equal(shareLinkExpiresInMinutes("view", true, { days: 7, hours: null }, DEFAULT_SHARE_LINK_LENGTHS), 7 * 24 * 60);
});

test("trade links last the configured trade length", () => {
  assert.equal(shareLinkExpiresInMinutes("trade", true, { days: 30, hours: null }, DEFAULT_SHARE_LINK_LENGTHS), 60);
  assert.equal(shareLinkExpiresInMinutes("trade", true, { days: 30, hours: null }, CUSTOM_LENGTHS), 24 * 60);
});

test("monitor links use the configured short length without long links", () => {
  assert.equal(shareLinkExpiresInMinutes("view", false, { days: 7, hours: null }, CUSTOM_LENGTHS), 3 * 60);
});

test("a requested length longer than the longest option is cut to it", () => {
  assert.equal(shareLinkExpiresInMinutes("view", true, { days: 30, hours: null }, CUSTOM_LENGTHS), 14 * 24 * 60);
});

test("a missing expiry uses the default option, or the first when the default is gone", () => {
  assert.equal(parseShareLinkExpiryDays(undefined, DEFAULT_SHARE_LINK_LENGTHS), 7);
  assert.equal(parseShareLinkExpiryDays(undefined, CUSTOM_LENGTHS), 2);
  assert.equal(parseShareLinkExpiryDays(0, CUSTOM_LENGTHS), null);
  assert.equal(parseShareLinkExpiryDays(1.5, CUSTOM_LENGTHS), null);
});

test("a link older than its length is cut off", () => {
  const issuedAt = new Date(Date.now() - 61 * ONE_MINUTE_MS);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * ONE_MINUTE_MS);
  assert.equal(cappedShareLinkLifetime(issuedAt, expiresAt, 60), null);
});

test("a link expires its length after it was issued, even if signed for longer", () => {
  const issuedAt = new Date(Date.now() - 10 * ONE_MINUTE_MS);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * ONE_MINUTE_MS);
  const maxMinutes = shareLinkMaxMinutes("trade", true, DEFAULT_SHARE_LINK_LENGTHS);
  const lifetime = cappedShareLinkLifetime(issuedAt, expiresAt, maxMinutes);
  assert.equal(lifetime?.expiresAt.getTime(), issuedAt.getTime() + 60 * ONE_MINUTE_MS);
});

test("a link signed for less than its length keeps its own expiry", () => {
  const issuedAt = new Date(Date.now() - 10 * ONE_MINUTE_MS);
  const expiresAt = new Date(Date.now() + 50 * ONE_MINUTE_MS);
  const lifetime = cappedShareLinkLifetime(issuedAt, expiresAt, 24 * 60);
  assert.equal(lifetime?.expiresAt.getTime(), expiresAt.getTime());
});

test("trade and short monitor links last the chosen hours, or the shortest choice when none is sent", () => {
  assert.equal(shareLinkExpiresInMinutes("trade", true, { days: 7, hours: 6 }, HOUR_CHOICE_LENGTHS), 6 * 60);
  assert.equal(shareLinkExpiresInMinutes("trade", true, { days: 7, hours: null }, HOUR_CHOICE_LENGTHS), 60);
  assert.equal(shareLinkExpiresInMinutes("view", false, { days: 7, hours: 3 }, HOUR_CHOICE_LENGTHS), 3 * 60);
});

test("chosen hours longer than the longest choice are cut to it", () => {
  assert.equal(shareLinkExpiresInMinutes("trade", true, { days: 7, hours: 48 }, HOUR_CHOICE_LENGTHS), 24 * 60);
  assert.equal(shareLinkExpiresInMinutes("view", false, { days: 7, hours: 24 }, HOUR_CHOICE_LENGTHS), 3 * 60);
});

test("existing links are capped by the longest hour choice", () => {
  assert.equal(shareLinkMaxMinutes("trade", true, HOUR_CHOICE_LENGTHS), 24 * 60);
  assert.equal(shareLinkMaxMinutes("view", false, HOUR_CHOICE_LENGTHS), 3 * 60);
});

test("an invalid hour choice is rejected and a missing one is null", () => {
  assert.equal(parseShareLinkExpiryHours(undefined), null);
  assert.equal(parseShareLinkExpiryHours(6), 6);
  assert.equal(parseShareLinkExpiryHours(0), undefined);
  assert.equal(parseShareLinkExpiryHours("6"), undefined);
});
