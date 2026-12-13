import {
  SHARE_LINK_GUEST_KEY_MAX_LENGTH,
  SHARE_LINK_GUEST_KEY_MIN_LENGTH,
} from "@magic-vault/shared";
import { and, eq, isNull, or, type AnyColumn, type SQL } from "drizzle-orm";
import { createHash } from "node:crypto";
import type { GuestOwnerColumns } from "./interfaces/guest-keys";

export function hashGuestKey(guestKey: string): string {
  return createHash("sha256").update(guestKey).digest("hex");
}

export function guestKeyHashFromHeader(headerValue: string | undefined): string | null {
  if (
    !headerValue ||
    headerValue.length < SHARE_LINK_GUEST_KEY_MIN_LENGTH ||
    headerValue.length > SHARE_LINK_GUEST_KEY_MAX_LENGTH
  ) {
    return null;
  }
  return hashGuestKey(headerValue);
}

export function ownedByGuestSql(
  columns: GuestOwnerColumns<AnyColumn>,
  guestKeyHash: string | null,
  guestUserId: string | null,
): SQL | undefined {
  const anonymousRowsOfThisBrowser = guestKeyHash
    ? and(eq(columns.guestKeyHash, guestKeyHash), isNull(columns.guestUserId))
    : undefined;
  if (!guestUserId) return anonymousRowsOfThisBrowser;
  return or(eq(columns.guestUserId, guestUserId), anonymousRowsOfThisBrowser);
}
