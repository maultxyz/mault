import {
  HAND_SCAN_MAX_CORNER_SHIFT_RATIO,
  HAND_SCAN_REARM_SHIFT_RATIO,
  HAND_SCAN_REMOVAL_TICKS,
  maxCornerShift,
  type CardContour,
} from "@magic-vault/shared";
import { MOBILE_HAND_SCAN_STILL_MS } from "@/lib/constants/scanner";
import type { HandScanTarget, HandScanTracker, LiveCorners } from "@/lib/interfaces/scanner";

export function handScanTargetKey({ scansIntoPile, scanPile, collection }: HandScanTarget): string {
  return scansIntoPile
    ? `pile:${scanPile.scope?.gameKey}:${scanPile.scope?.lang}`
    : `collection:${collection?.guid}`;
}

export function createHandScanTracker(): HandScanTracker {
  let armed = true;
  let absentTicks = 0;
  let last: { contour: CardContour; seenAt: number } | null = null;
  let stillAnchor: { contour: CardContour; since: number } | null = null;
  let captured: CardContour | null = null;
  let stillMs = 0;

  return {
    update(corners: LiveCorners | null, canCapture: boolean, now = Date.now()): boolean {
      if (!corners) {
        stillAnchor = null;
        stillMs = 0;
        last = null;
        absentTicks++;
        if (absentTicks >= HAND_SCAN_REMOVAL_TICKS) armed = true;
        return false;
      }
      absentTicks = 0;
      const frameSize = Math.max(corners.frameWidth, corners.frameHeight);
      const previous = last;
      last = { contour: corners.contour, seenAt: now };
      if (
        !armed &&
        canCapture &&
        (!captured || maxCornerShift(captured, corners.contour) > frameSize * HAND_SCAN_REARM_SHIFT_RATIO)
      ) {
        armed = true;
      }
      if (!armed || !canCapture || !previous) {
        stillAnchor = null;
        stillMs = 0;
        return false;
      }
      const maxShift = frameSize * HAND_SCAN_MAX_CORNER_SHIFT_RATIO;
      if (!stillAnchor || maxCornerShift(stillAnchor.contour, corners.contour) > maxShift) {
        stillAnchor =
          maxCornerShift(previous.contour, corners.contour) <= maxShift
            ? { contour: previous.contour, since: previous.seenAt }
            : null;
      }
      stillMs = stillAnchor ? now - stillAnchor.since : 0;
      if (stillMs < MOBILE_HAND_SCAN_STILL_MS) return false;
      stillAnchor = null;
      stillMs = 0;
      armed = false;
      captured = corners.contour;
      return true;
    },
    holdStillProgress(): number {
      if (!armed || last === null) return 0;
      return Math.min(1, stillMs / MOBILE_HAND_SCAN_STILL_MS);
    },
    isWaitingForStillCard(): boolean {
      return armed && last !== null;
    },
  };
}
