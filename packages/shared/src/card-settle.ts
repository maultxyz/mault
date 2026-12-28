import {
  CARD_SETTLE_MAX_CORNER_SHIFT_RATIO,
  CARD_SETTLE_STABLE_TICKS,
  PHONE_CAMERA_CARD_SETTLE_MIN_GAP_MS,
} from "./constants/scanner.constant";
import type {
  CaptureStillCardFrameOptions,
  WaitUntilCardSettlesOptions,
} from "./interfaces/phone-camera.interface";
import type {
  CardSettleTracker,
  SharpnessBaseline,
} from "./interfaces/scan-identify.interface";
import type { CardContour } from "./interfaces/scanner.interface";
import { maxCornerShift } from "./vision";

export function createCardSettleTracker(
  stableTicksNeeded = CARD_SETTLE_STABLE_TICKS,
  maxCornerShiftRatio = CARD_SETTLE_MAX_CORNER_SHIFT_RATIO,
  sharpnessBaseline: SharpnessBaseline | null = null,
): CardSettleTracker {
  let previous: CardContour | null = null;
  let stableTicks = 0;
  return {
    observe({ cardPresent, contour, sharpness }, frameLongSidePx) {
      if (!cardPresent || !contour) {
        previous = null;
        stableTicks = 0;
        return false;
      }
      const isStill =
        previous !== null &&
        maxCornerShift(previous, contour) <=
          frameLongSidePx * maxCornerShiftRatio;
      previous = contour;
      stableTicks = isStill ? stableTicks + 1 : 0;
      const isSharpEnough = sharpnessBaseline?.isSharpEnough(sharpness) ?? true;
      sharpnessBaseline?.record(sharpness);
      return stableTicks >= stableTicksNeeded && isSharpEnough;
    },
    settlesOnNextStillFrame() {
      return previous !== null && stableTicks >= stableTicksNeeded - 1;
    },
    reset() {
      previous = null;
      stableTicks = 0;
    },
  };
}

function delay(ms: number): Promise<null> {
  return new Promise((resolve) => setTimeout(() => resolve(null), Math.max(0, ms)));
}

export async function waitUntilCardSettles({
  observeCard,
  maxWaitMs,
  minimumWaitMs = 0,
  isCancelled = () => false,
  minimumGapBetweenObservationsMs = PHONE_CAMERA_CARD_SETTLE_MIN_GAP_MS,
  sharpnessBaseline,
}: WaitUntilCardSettlesOptions): Promise<boolean> {
  const tracker = createCardSettleTracker(
    CARD_SETTLE_STABLE_TICKS,
    CARD_SETTLE_MAX_CORNER_SHIFT_RATIO,
    sharpnessBaseline ?? null,
  );
  const startedAt = Date.now();
  const deadline = startedAt + maxWaitMs;
  while (!isCancelled()) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) return false;
    const observation = await Promise.race([
      observeCard().catch(() => null),
      delay(remainingMs),
    ]);
    if (isCancelled()) return false;
    const settled = tracker.observe(
      observation ?? { cardPresent: false, contour: null },
      observation?.frameLongSidePx ?? 0,
    );
    if (settled && Date.now() - startedAt >= minimumWaitMs) return true;
    const gapMs = Math.min(minimumGapBetweenObservationsMs, deadline - Date.now());
    if (gapMs > 0) await delay(gapMs);
  }
  return false;
}

export async function captureStillCardFrame<Frame>({
  observeFrame,
  releaseFrame,
  minimumWaitMs,
  stillCardTimeoutMs,
  minimumGapBetweenObservationsMs,
  sharpnessBaseline,
}: CaptureStillCardFrameOptions<Frame>): Promise<Frame | null> {
  let latest: { frame: Frame } | null = null;
  let sharpest: { frame: Frame; sharpness: number } | null = null;
  let isFinished = false;
  const releaseUnlessKept = (frame: Frame | undefined, ...kept: (Frame | undefined)[]) => {
    if (frame !== undefined && !kept.includes(frame)) releaseFrame(frame);
  };
  const keep = (frame: Frame, sharpness: number) => {
    const replacedLatest = latest?.frame;
    const replacedSharpest = sharpest?.frame;
    latest = { frame };
    if (!sharpest || sharpness >= sharpest.sharpness) sharpest = { frame, sharpness };
    releaseUnlessKept(replacedLatest, sharpest.frame);
    if (replacedSharpest !== replacedLatest)
      releaseUnlessKept(replacedSharpest, sharpest.frame);
  };
  const isSettled = await waitUntilCardSettles({
    observeCard: async () => {
      const { frame, observation } = await observeFrame();
      if (isFinished || !observation.cardPresent || !observation.contour) releaseFrame(frame);
      else keep(frame, observation.sharpness ?? 0);
      return observation;
    },
    minimumWaitMs,
    maxWaitMs: minimumWaitMs + stillCardTimeoutMs,
    minimumGapBetweenObservationsMs,
    sharpnessBaseline,
  });
  isFinished = true;
  const latestFrame = (latest as { frame: Frame } | null)?.frame;
  const sharpestFrame = (sharpest as { frame: Frame } | null)?.frame;
  const captured = isSettled ? latestFrame : sharpestFrame;
  releaseUnlessKept(latestFrame, captured);
  if (sharpestFrame !== latestFrame) releaseUnlessKept(sharpestFrame, captured);
  return captured ?? null;
}
