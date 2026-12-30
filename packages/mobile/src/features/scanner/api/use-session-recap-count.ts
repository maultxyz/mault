import { useEffect, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { SESSION_RECAP_COUNT_DURATION_MS } from "@/lib/constants/scanner";

export function useSessionRecapCount(target: number): number {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(reduceMotion ? target : 0);
  useEffect(() => {
    if (reduceMotion) {
      setValue(target);
      return;
    }
    let frame = 0;
    const startedAt = Date.now();
    const tick = () => {
      const elapsed = Math.min(1, (Date.now() - startedAt) / SESSION_RECAP_COUNT_DURATION_MS);
      setValue(target * (1 - Math.pow(1 - elapsed, 3)));
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion, target]);
  return value;
}
