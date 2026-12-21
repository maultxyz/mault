import {
  SORTER_DISPLAY_NO_VALUE,
  SORTER_DISPLAY_UPDATE_INTERVAL_MS,
  isFirmwareFeatureSupported,
} from "./constants/firmware.constant";
import type { SorterIdleCommandLink } from "./interfaces/devices.interface";
import type {
  SorterDisplayStats,
  SorterDisplayUpdater,
} from "./interfaces/firmware.interface";

export function sessionCardsPerHour(
  sessionCardCount: number,
  sessionElapsedMs: number,
): number | null {
  return sessionElapsedMs > 0
    ? Math.round((sessionCardCount / sessionElapsedMs) * 3_600_000)
    : null;
}

export function sorterDisplayStats(
  sessionCardCount: number,
  sessionElapsedMs: number,
): SorterDisplayStats {
  return {
    cards: sessionCardCount,
    cardsPerHour:
      sessionCardsPerHour(sessionCardCount, sessionElapsedMs) ??
      SORTER_DISPLAY_NO_VALUE,
  };
}

export function supportsSorterDisplay(
  firmwareVersion: string | null | undefined,
): boolean {
  return isFirmwareFeatureSupported(firmwareVersion, "statusDisplay");
}

export async function sendSorterDisplayStats(
  link: SorterIdleCommandLink,
  firmwareVersion: string | null | undefined,
  stats: SorterDisplayStats,
): Promise<boolean> {
  if (!supportsSorterDisplay(firmwareVersion)) return false;
  const reply = await link.runWhenIdle(() =>
    link.sendParsed({ setDisplay: stats }),
  );
  return reply?.status === "ok";
}

export function sameDisplayStats(
  a: SorterDisplayStats | null,
  b: SorterDisplayStats | null,
): boolean {
  return (
    a !== null &&
    b !== null &&
    a.cards === b.cards &&
    a.cardsPerHour === b.cardsPerHour
  );
}

export function sorterDisplayUpdateDelayMs(
  lastAttemptAt: number,
  nowMs: number,
  intervalMs: number = SORTER_DISPLAY_UPDATE_INTERVAL_MS,
): number {
  return Math.max(0, lastAttemptAt + intervalMs - nowMs);
}

export function createSorterDisplayUpdater(
  send: (stats: SorterDisplayStats) => Promise<boolean>,
  intervalMs: number = SORTER_DISPLAY_UPDATE_INTERVAL_MS,
): SorterDisplayUpdater {
  let wanted: SorterDisplayStats | null = null;
  let shown: SorterDisplayStats | null = null;
  let lastAttemptAt = Number.NEGATIVE_INFINITY;
  let isSending = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const schedule = () => {
    if (isSending || timer !== null || wanted === null) return;
    if (sameDisplayStats(wanted, shown)) return;
    timer = setTimeout(
      flush,
      sorterDisplayUpdateDelayMs(lastAttemptAt, Date.now(), intervalMs),
    );
  };

  const flush = () => {
    timer = null;
    const stats = wanted;
    if (stats === null || sameDisplayStats(stats, shown)) return;
    isSending = true;
    lastAttemptAt = Date.now();
    void send(stats)
      .then(
        (wasShown) => {
          if (wasShown) shown = stats;
        },
        () => {},
      )
      .finally(() => {
        isSending = false;
        schedule();
      });
  };

  return {
    update: (stats) => {
      wanted = stats;
      schedule();
    },
    forget: () => {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      wanted = null;
      shown = null;
    },
  };
}
