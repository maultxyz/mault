import type {
  GuestModerationEndpoint,
  GuestModerationTarget,
} from "./interfaces/guest-moderation.interface";

export function guestModerationPath(
  target: GuestModerationTarget,
  endpoint: GuestModerationEndpoint,
): string {
  const encodedGuid = encodeURIComponent(target.guid);
  return target.source === "tradeOffer"
    ? `/trade-offers/${encodedGuid}/${endpoint}`
    : `/business/reservations/requests/${encodedGuid}/${endpoint}`;
}
