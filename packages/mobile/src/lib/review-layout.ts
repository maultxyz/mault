import { PHONE_REVIEW_LAYOUT_KEY, REVIEW_LAYOUT_KEY } from "@/lib/constants/storage-keys";
import type { PhoneReviewLayout, ReviewLayout } from "@/lib/interfaces/cards";
import { readKv, writeKv } from "@/lib/storage/kv";

export function readReviewLayout(): ReviewLayout {
  return readKv(REVIEW_LAYOUT_KEY) === "single" ? "single" : "grid";
}

export function saveReviewLayout(layout: ReviewLayout): void {
  writeKv(REVIEW_LAYOUT_KEY, layout);
}

export function readPhoneReviewLayout(): PhoneReviewLayout {
  return readKv(PHONE_REVIEW_LAYOUT_KEY) === "grid" ? "grid" : "swipe";
}

export function savePhoneReviewLayout(layout: PhoneReviewLayout): void {
  writeKv(PHONE_REVIEW_LAYOUT_KEY, layout);
}

export function opensReviewScreen(isSwipeReviewEnabled: boolean): boolean {
  return isSwipeReviewEnabled || readReviewLayout() === "grid";
}
