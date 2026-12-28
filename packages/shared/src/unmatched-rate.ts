import {
  UNMATCHED_RATE_MIN_SCANS,
  UNMATCHED_RATE_THRESHOLD,
  UNMATCHED_RATE_WARNING_COOLDOWN_MS,
  UNMATCHED_RATE_WINDOW,
} from "./constants/unmatched-rate.constant";
import type { UnmatchedRateTracker } from "./interfaces/unmatched-rate.interface";

export function createUnmatchedRateTracker(): UnmatchedRateTracker {
  let outcomes: boolean[] = [];
  let lastWarnedAt: number | null = null;
  return {
    record(matched, now = Date.now()) {
      outcomes = [...outcomes, matched].slice(-UNMATCHED_RATE_WINDOW);
      if (outcomes.length < UNMATCHED_RATE_MIN_SCANS) return false;
      const unmatchedCount = outcomes.filter((isMatch) => !isMatch).length;
      if (unmatchedCount / outcomes.length < UNMATCHED_RATE_THRESHOLD) return false;
      if (lastWarnedAt !== null && now - lastWarnedAt < UNMATCHED_RATE_WARNING_COOLDOWN_MS) return false;
      lastWarnedAt = now;
      outcomes = [];
      return true;
    },
  };
}
