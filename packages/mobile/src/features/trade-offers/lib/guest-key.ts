import type { GuestClaimKind, GuestClaims } from "@magic-vault/shared";
import * as Crypto from "expo-crypto";
import { TRADE_GUEST_CLAIMS_KEY, TRADE_GUEST_KEY } from "@/lib/constants/storage-keys";
import { readKv, readKvJson, writeKv, writeKvJson } from "@/lib/storage/kv";

export function unclaimedGuestKey(kind: GuestClaimKind, userId: string): string | null {
  const guestKey = readKv(TRADE_GUEST_KEY);
  return guestKey && readGuestClaims()[kind] !== userId ? guestKey : null;
}

export function rememberGuestClaim(kind: GuestClaimKind, userId: string): void {
  writeKvJson(TRADE_GUEST_CLAIMS_KEY, { ...readGuestClaims(), [kind]: userId } satisfies GuestClaims);
}

function readGuestClaims(): GuestClaims {
  return readKvJson<GuestClaims | null>(TRADE_GUEST_CLAIMS_KEY, null) ?? {};
}

export function tradeGuestKey(): string {
  writeKv(TRADE_GUEST_CLAIMS_KEY, null);
  const stored = readKv(TRADE_GUEST_KEY);
  if (stored) return stored;
  const created = `${Crypto.randomUUID()}${Crypto.randomUUID()}`.replace(/-/g, "");
  writeKv(TRADE_GUEST_KEY, created);
  return created;
}
