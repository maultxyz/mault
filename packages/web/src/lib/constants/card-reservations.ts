import {
  type Icon,
  IconBookmark,
  IconCircleCheck,
  IconClock,
  IconLock,
  IconTruckDelivery,
} from "@tabler/icons-react";
import type { CardReservationStage, CardReservationStatus } from "@magic-vault/shared";

export const PUBLIC_CARD_RESERVATIONS_QUERY_KEY = "public-card-reservations";
export const PUBLIC_CARD_RESERVATIONS_STALE_MS = 30_000;
export const CARD_RESERVATIONS_QUERY_KEY = "reservations";
export const CARD_RESERVATION_STATUS_BADGE_VARIANTS: Record<
  CardReservationStatus,
  "info" | "success" | "secondary" | "destructive"
> = {
  ready: "info",
  waiting: "info",
  collected: "success",
  cancelled: "secondary",
  released: "secondary",
  expired: "secondary",
  unavailable: "destructive",
};
export const CARD_RESERVATION_LIST_SKELETON_COUNT = 4;
export const RESERVATION_POLICY_COLLAPSED_MAX_LENGTH = 280;
export const RESERVATION_POLICY_COLLAPSED_MAX_LINES = 6;
export const PUBLIC_RESERVATION_COMPOSER_PARAM = "reserve";
export const PUBLIC_RESERVATION_COMPOSER_PARAM_VALUE = "1";
export const RESERVATION_CART_STORAGE_KEY_PREFIX = "mault:reservation-cart:";
export const CARD_RESERVATION_REQUEST_BUSY_KEY_PREFIX = "request:";
export const CARD_RESERVATION_PICK_BUSY_KEY_PREFIX = "pick:";
export const CARD_RESERVATION_STAGE_BADGE_VARIANTS: Record<
  CardReservationStage,
  "info" | "success" | "secondary" | "destructive" | "warning"
> = {
  readyForPickup: "success",
  beingPicked: "info",
  toPull: "warning",
  waiting: "secondary",
  collected: "success",
  cancelled: "secondary",
  released: "secondary",
  expired: "secondary",
  unavailable: "destructive",
};
export const CARD_RESERVATION_REQUEST_PARAM = "request";
export const MY_CARD_RESERVATIONS_QUERY_KEY = "my-card-reservations";
export const GUEST_CANCEL_REQUEST_KEY_PREFIX = "request:";
export const CARD_RESERVATION_REQUEST_SKELETON_COUNT = 2;
export const CARD_RESERVATION_REQUEST_SKELETON_CARD_COUNT = 2;
export const MY_CARD_RESERVATION_STAGE_ICONS: Record<"readyForPickup" | "held" | "waiting", Icon> = {
  readyForPickup: IconCircleCheck,
  held: IconLock,
  waiting: IconClock,
};
export const CARD_RESERVATION_NEXT_STEP_ICONS: Record<
  "readyForPickup" | "beingPicked" | "toPull" | "waiting",
  Icon
> = {
  readyForPickup: IconBookmark,
  beingPicked: IconTruckDelivery,
  toPull: IconTruckDelivery,
  waiting: IconClock,
};
