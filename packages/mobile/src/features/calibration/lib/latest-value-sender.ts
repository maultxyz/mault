import type { LatestValueSender } from "@/lib/interfaces/calibration";

export function createLatestValueSender<T>(
  send: (value: T) => Promise<void>,
  onError: () => void,
  delayMs: number,
): LatestValueSender<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let sending: Promise<void> = Promise.resolve();
  const sendAfterPrevious = (value: T) => {
    const result = sending.then(() => send(value));
    sending = result.catch(() => undefined);
    return result;
  };
  return {
    schedule: (value) => {
      clearTimeout(timer);
      timer = setTimeout(() => void sendAfterPrevious(value).catch(onError), delayMs);
    },
    sendNow: (value) => {
      clearTimeout(timer);
      return sendAfterPrevious(value);
    },
  };
}
