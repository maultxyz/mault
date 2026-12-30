import { STREAM_CONNECTIONS_PER_USER_MAX } from "./constants/sse";

const openStreamsByUserId = new Map<string, number>();

export function openStreamCount(): number {
  let count = 0;
  for (const openStreams of openStreamsByUserId.values()) count += openStreams;
  return count;
}

export function claimUserStream(userId: string): (() => void) | null {
  const open = openStreamsByUserId.get(userId) ?? 0;
  if (open >= STREAM_CONNECTIONS_PER_USER_MAX) return null;
  openStreamsByUserId.set(userId, open + 1);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const remaining = (openStreamsByUserId.get(userId) ?? 1) - 1;
    if (remaining <= 0) openStreamsByUserId.delete(userId);
    else openStreamsByUserId.set(userId, remaining);
  };
}
