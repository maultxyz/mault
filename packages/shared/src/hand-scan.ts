import { cardFingerprintChange, cardFingerprintSimilarity } from "./card-fingerprint";
import {
  HAND_SCAN_ABSENT_CARD_MS,
  HAND_SCAN_BLURRY_CARD_MAX_WAIT_MS,
  HAND_SCAN_CARD_JUMP_RATIO,
  HAND_SCAN_EMPTY_SPOT_MAX_CHANGE,
  HAND_SCAN_EMPTY_SPOT_MS,
  HAND_SCAN_FAST_OBSERVATION_MS,
  HAND_SCAN_INTERRUPTION_MIN_FRAMES,
  HAND_SCAN_SAME_CARD_MIN_SIMILARITY,
  HAND_SCAN_SAME_POSE_RATIO,
  HAND_SCAN_STILL_CARD_MIN_SIMILARITY,
  HAND_SCAN_STILL_CARD_MS,
  HAND_SCAN_STILL_POSE_RATIO,
} from "./constants/scanner.constant";
import type {
  CardFingerprint,
  HandScanCapture,
  HandScanCardTracker,
  HandScanCardTrackerOptions,
  HandScanObservation,
  SeenCard,
} from "./interfaces/hand-scan.interface";
import type { CardContour } from "./interfaces/scanner.interface";
import { maxCornerShift } from "./vision";

function cardShiftRatio(from: CardContour, to: CardContour): number {
  const diagonal = Math.hypot(
    to.bottomRight.x - to.topLeft.x,
    to.bottomRight.y - to.topLeft.y,
  );
  return diagonal > 0 ? maxCornerShift(from, to) / diagonal : Infinity;
}

export function createHandScanCardTracker({
  sharpnessBaseline,
}: HandScanCardTrackerOptions = {}): HandScanCardTracker {
  let frameWidth = 0;
  let frameHeight = 0;
  let capturedCard: SeenCard | null = null;
  let currentCard: SeenCard | null = null;
  let stillCard: (SeenCard & { since: number }) | null = null;
  let stillMs = 0;
  let wasInterrupted = false;
  let framesWithoutCapturedCard = 0;
  let sawSameCardElsewhere = false;
  let absentSince: number | null = null;
  let emptySpot: { fingerprint: CardFingerprint; since: number } | null = null;
  let lastActivityAt = -Infinity;

  const stopWaiting = () => {
    stillCard = null;
    stillMs = 0;
  };
  const restOnCapturedCard = (card: SeenCard) => {
    capturedCard = card;
    wasInterrupted = false;
    framesWithoutCapturedCard = 0;
    sawSameCardElsewhere = false;
    stopWaiting();
  };
  const reset = () => {
    capturedCard = null;
    currentCard = null;
    wasInterrupted = false;
    framesWithoutCapturedCard = 0;
    sawSameCardElsewhere = false;
    absentSince = null;
    emptySpot = null;
    lastActivityAt = -Infinity;
    stopWaiting();
  };

  const noteFrameWithoutCapturedCard = () => {
    framesWithoutCapturedCard++;
    if (framesWithoutCapturedCard >= HAND_SCAN_INTERRUPTION_MIN_FRAMES) wasInterrupted = true;
  };

  const observeNoCard = (fingerprintAt: HandScanObservation["fingerprintAt"], now: number) => {
    currentCard = null;
    stopWaiting();
    if (!capturedCard) return;
    const spot = fingerprintAt(capturedCard.contour);
    if (
      cardFingerprintSimilarity(spot, capturedCard.fingerprint) >=
      HAND_SCAN_SAME_CARD_MIN_SIMILARITY
    ) {
      absentSince = null;
      emptySpot = null;
      if (!wasInterrupted) framesWithoutCapturedCard = 0;
      return;
    }
    noteFrameWithoutCapturedCard();
    lastActivityAt = now;
    absentSince ??= now;
    const isSpotUnchanged =
      emptySpot !== null &&
      cardFingerprintChange(emptySpot.fingerprint, spot) <= HAND_SCAN_EMPTY_SPOT_MAX_CHANGE;
    emptySpot = {
      fingerprint: spot,
      since: isSpotUnchanged && emptySpot ? emptySpot.since : now,
    };
    if (
      now - emptySpot.since >= HAND_SCAN_EMPTY_SPOT_MS ||
      now - absentSince >= HAND_SCAN_ABSENT_CARD_MS
    ) {
      capturedCard = null;
    }
  };

  const updateStillness = (card: SeenCard, now: number) => {
    const isStill =
      stillCard !== null &&
      cardShiftRatio(stillCard.contour, card.contour) <= HAND_SCAN_STILL_POSE_RATIO &&
      cardFingerprintSimilarity(stillCard.fingerprint, card.fingerprint) >=
        HAND_SCAN_STILL_CARD_MIN_SIMILARITY;
    if (!isStill) stillCard = { ...card, since: now };
    stillMs = stillCard ? now - stillCard.since : 0;
    return stillMs >= HAND_SCAN_STILL_CARD_MS;
  };

  return {
    update({
      contour,
      frameWidth: width,
      frameHeight: height,
      sharpness,
      fingerprintAt,
      canCapture,
      now = Date.now(),
    }): HandScanCapture | null {
      if (width !== frameWidth || height !== frameHeight) {
        reset();
        frameWidth = width;
        frameHeight = height;
      }
      if (!contour) {
        observeNoCard(fingerprintAt, now);
        return null;
      }
      absentSince = null;
      emptySpot = null;
      const card: SeenCard = { contour, fingerprint: fingerprintAt(contour) };
      currentCard = card;
      const isSharpEnough = sharpnessBaseline?.isSharpEnough(sharpness) ?? true;
      sharpnessBaseline?.record(sharpness);

      const shift = capturedCard ? cardShiftRatio(capturedCard.contour, contour) : Infinity;
      const looksLikeCapturedCard =
        capturedCard !== null &&
        cardFingerprintSimilarity(card.fingerprint, capturedCard.fingerprint) >=
          HAND_SCAN_SAME_CARD_MIN_SIMILARITY;
      if (capturedCard) {
        const isElsewhere = shift > HAND_SCAN_CARD_JUMP_RATIO;
        const movedAfterBriefInterruption =
          framesWithoutCapturedCard > 0 && shift > HAND_SCAN_STILL_POSE_RATIO;
        if (
          looksLikeCapturedCard &&
          !wasInterrupted &&
          !isElsewhere &&
          !movedAfterBriefInterruption
        ) {
          restOnCapturedCard({ ...capturedCard, contour });
          return null;
        }
        if (looksLikeCapturedCard && movedAfterBriefInterruption) wasInterrupted = true;
        else noteFrameWithoutCapturedCard();
        if (looksLikeCapturedCard && isElsewhere) sawSameCardElsewhere = true;
      }

      lastActivityAt = now;
      if (!updateStillness(card, now)) return null;

      const isInCapturedPose = shift <= HAND_SCAN_SAME_POSE_RATIO;
      if (
        capturedCard &&
        looksLikeCapturedCard &&
        isInCapturedPose &&
        !sawSameCardElsewhere
      ) {
        restOnCapturedCard({ ...capturedCard, contour });
        return null;
      }
      if (!canCapture) return null;
      if (!isSharpEnough && stillMs < HAND_SCAN_BLURRY_CARD_MAX_WAIT_MS) return null;
      const expectsDifferentCard =
        capturedCard !== null && !looksLikeCapturedCard && isInCapturedPose;
      restOnCapturedCard(card);
      return { expectsDifferentCard };
    },
    acceptCurrentCard() {
      if (currentCard) restOnCapturedCard(currentCard);
    },
    isWaitingForStillCard: () => stillCard !== null,
    holdStillProgress: () => Math.min(1, stillMs / HAND_SCAN_STILL_CARD_MS),
    needsFastObservation: (now = Date.now()) =>
      now - lastActivityAt < HAND_SCAN_FAST_OBSERVATION_MS,
    reset,
  };
}
