import type { GuideKeepScreenOnStore } from "@/lib/interfaces/guide";

let isKeepingScreenOn = false;
const listeners = new Set<() => void>();

export const guideKeepScreenOnStore: GuideKeepScreenOnStore = {
  subscribe: (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  getSnapshot: () => isKeepingScreenOn,
  set: (nextIsKeepingScreenOn) => {
    isKeepingScreenOn = nextIsKeepingScreenOn;
    for (const listener of listeners) listener();
  },
};

export const screenWakeLockSupport = {
  subscribe: () => () => {},
  getSnapshot: () => "wakeLock" in navigator,
  getServerSnapshot: () => false,
};
