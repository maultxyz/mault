import type { LedSequencePlayback } from "@/lib/interfaces/led-rules";
import { ledRuleTotalDurationMs, type LedRuleStep } from "@magic-vault/shared";
import { useCallback, useEffect, useRef, useState } from "react";

export function useLedSequencePlayback(steps: LedRuleStep[]): LedSequencePlayback {
  const [elapsedMs, setElapsedMs] = useState<number | null>(null);
  const frameRef = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);

  const stop = useCallback(() => {
    cancel();
    setElapsedMs(null);
  }, [cancel]);

  const play = useCallback(() => {
    cancel();
    const totalMs = ledRuleTotalDurationMs(steps);
    const startedAt = performance.now();
    const tick = (now: number) => {
      const elapsed = now - startedAt;
      if (elapsed >= totalMs) {
        frameRef.current = null;
        setElapsedMs(null);
        return;
      }
      setElapsedMs(elapsed);
      frameRef.current = requestAnimationFrame(tick);
    };
    setElapsedMs(0);
    frameRef.current = requestAnimationFrame(tick);
  }, [cancel, steps]);

  useEffect(() => cancel, [cancel]);

  return { elapsedMs, isPlaying: elapsedMs !== null, play, stop };
}
