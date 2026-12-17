import {
  SHARPNESS_BASELINE_MIN_RATIO,
  SHARPNESS_BASELINE_MIN_SAMPLES,
  SHARPNESS_BASELINE_PERCENTILE,
  SHARPNESS_BASELINE_WINDOW,
} from "./constants/scanner.constant";
import { DEFAULT_MIN_SHARPNESS } from "./constants/vision-model.constant";
import type { SharpnessBaseline } from "./interfaces/scan-identify.interface";

export function createSharpnessBaseline(): SharpnessBaseline {
  let recent: number[] = [];
  const minimumSharpness = (): number | null => {
    if (recent.length < SHARPNESS_BASELINE_MIN_SAMPLES) return null;
    const sorted = [...recent].sort((a, b) => a - b);
    const index = Math.min(
      sorted.length - 1,
      Math.floor(sorted.length * SHARPNESS_BASELINE_PERCENTILE),
    );
    return Math.max(
      DEFAULT_MIN_SHARPNESS,
      sorted[index] * SHARPNESS_BASELINE_MIN_RATIO,
    );
  };
  return {
    record(sharpness) {
      if (sharpness == null || !Number.isFinite(sharpness)) return;
      recent = [...recent, sharpness].slice(-SHARPNESS_BASELINE_WINDOW);
    },
    isSharpEnough(sharpness) {
      if (sharpness == null) return true;
      const minimum = minimumSharpness();
      return minimum === null || sharpness >= minimum;
    },
    minimumSharpness,
    reset() {
      recent = [];
    },
  };
}
