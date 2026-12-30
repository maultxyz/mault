import {
  WEBHOOK_DELIVERY_ERROR_RETRY_MS,
  WEBHOOK_DELIVERY_MIN_WAKE_MS,
} from "../constants/webhooks";
import type { DueWorkPump, DueWorkPumpOptions } from "../interfaces/webhooks";

export function createDueWorkPump<T>({
  name,
  concurrency,
  claimDue,
  run,
  msUntilNextDue,
}: DueWorkPumpOptions<T>): DueWorkPump {
  let activeCount = 0;
  let isPumping = false;
  let isWakeRequested = false;
  let wakeTimer: ReturnType<typeof setTimeout> | null = null;

  const clearWakeTimer = () => {
    if (wakeTimer) clearTimeout(wakeTimer);
    wakeTimer = null;
  };
  const wakeAfter = (delayMs: number) => {
    clearWakeTimer();
    wakeTimer = setTimeout(
      () => {
        wakeTimer = null;
        void pump();
      },
      Math.max(delayMs, WEBHOOK_DELIVERY_MIN_WAKE_MS),
    );
    wakeTimer.unref();
  };

  const startDueWork = async () => {
    for (;;) {
      const freeCount = concurrency - activeCount;
      if (freeCount <= 0) return;
      const claimed = await claimDue(freeCount);
      if (claimed.length === 0) {
        const delayMs = await msUntilNextDue();
        if (delayMs === null) clearWakeTimer();
        else wakeAfter(delayMs);
        return;
      }
      for (const item of claimed) {
        activeCount++;
        run(item)
          .catch((error) => console.error(`[${name}] Failed:`, error))
          .finally(() => {
            activeCount--;
            void pump();
          });
      }
    }
  };

  async function pump(): Promise<void> {
    if (isPumping) {
      isWakeRequested = true;
      return;
    }
    isPumping = true;
    try {
      do {
        isWakeRequested = false;
        await startDueWork();
      } while (isWakeRequested);
    } catch (error) {
      console.error(`[${name}] Couldn't claim work:`, error);
      wakeAfter(WEBHOOK_DELIVERY_ERROR_RETRY_MS);
    } finally {
      isPumping = false;
    }
  }

  return { wake: () => void pump() };
}
