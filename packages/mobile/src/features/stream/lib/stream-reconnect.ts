import { isStreamRefusedStatus, streamReconnectDelayMs } from "@magic-vault/shared";
import type { StreamReconnectPolicy } from "@/lib/interfaces/stream";

export function createStreamReconnectPolicy(): StreamReconnectPolicy {
  let failedAttempts = 0;
  return {
    opened: () => {
      failedAttempts = 0;
    },
    delayAfterError: (event) => {
      const isRefused = isStreamRefusedStatus(event.xhrStatus ?? 0);
      return streamReconnectDelayMs(failedAttempts++, isRefused);
    },
  };
}
