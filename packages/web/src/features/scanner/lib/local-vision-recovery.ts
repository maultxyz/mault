import {
  LOCAL_VISION_MAX_CONSECUTIVE_FAILURES,
  LOCAL_VISION_RETRY_AFTER_FAILURE_MS,
} from "@/lib/constants/scanner";
import type {
  LocalVisionFallbackEvent,
  LocalVisionKind,
  LocalVisionRecovery,
} from "@/lib/interfaces/scanner";

const fallbackListeners = new Set<(event: LocalVisionFallbackEvent) => void>();

export function subscribeLocalVisionFallback(
  listener: (event: LocalVisionFallbackEvent) => void,
): () => void {
  fallbackListeners.add(listener);
  return () => {
    fallbackListeners.delete(listener);
  };
}

export function createLocalVisionRecovery(
  kind: LocalVisionKind,
  onChange: () => void = () => {},
): LocalVisionRecovery {
  let consecutiveFailures = 0;
  let isPaused = false;
  let isStopped = false;
  let resumeTimer: ReturnType<typeof setTimeout> | null = null;
  const announce = (isPermanent: boolean) =>
    fallbackListeners.forEach((listener) => listener({ kind, isPermanent }));
  return {
    isAvailable: () => !isPaused && !isStopped,
    recordSuccess() {
      consecutiveFailures = 0;
    },
    recordFailure() {
      if (isStopped || isPaused) return;
      consecutiveFailures++;
      if (consecutiveFailures >= LOCAL_VISION_MAX_CONSECUTIVE_FAILURES) {
        isStopped = true;
        announce(true);
        onChange();
        return;
      }
      isPaused = true;
      announce(false);
      onChange();
      resumeTimer = setTimeout(() => {
        resumeTimer = null;
        isPaused = false;
        onChange();
      }, LOCAL_VISION_RETRY_AFTER_FAILURE_MS);
    },
    stop() {
      if (isStopped) return;
      isStopped = true;
      if (resumeTimer) clearTimeout(resumeTimer);
      announce(true);
      onChange();
    },
  };
}
