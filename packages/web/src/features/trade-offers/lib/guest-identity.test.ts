import { beforeEach, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/session", () => ({ getAuthSession: async () => null }));

import { guestRequestHeaders, rememberGuestClaim, unclaimedGuestKey } from "./guest-identity";

beforeEach(() => localStorage.clear());

it("has nothing to claim when the device was never used as a guest", () => {
  expect(unclaimedGuestKey("tradeOffers", "user")).toBeNull();
});

it("claims once per user and kind", async () => {
  await guestRequestHeaders();
  expect(unclaimedGuestKey("tradeOffers", "user")).not.toBeNull();
  rememberGuestClaim("tradeOffers", "user");
  expect(unclaimedGuestKey("tradeOffers", "user")).toBeNull();
  expect(unclaimedGuestKey("cardReservations", "user")).not.toBeNull();
  expect(unclaimedGuestKey("tradeOffers", "other-user")).not.toBeNull();
});

it("claims again after the device was used as a guest once more", async () => {
  await guestRequestHeaders();
  rememberGuestClaim("tradeOffers", "user");
  await guestRequestHeaders();
  expect(unclaimedGuestKey("tradeOffers", "user")).not.toBeNull();
});
