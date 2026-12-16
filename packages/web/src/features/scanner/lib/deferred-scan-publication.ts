import type { DeferredScanPublication } from "@/lib/interfaces/scanner";

export function createDeferredScanPublication(): DeferredScanPublication {
  const pending: (() => void)[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    for (const publish of pending.splice(0)) publish();
  };
  return {
    defer(publish) {
      pending.push(publish);
      timer ??= setTimeout(flush, 0);
    },
    flush,
  };
}
