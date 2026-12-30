import type { SessionRecapPayload } from "@/lib/interfaces/scanner";

let currentSessionRecap: SessionRecapPayload | null = null;

export function openSessionRecapWith(payload: SessionRecapPayload): void {
  currentSessionRecap = payload;
}

export function readSessionRecap(): SessionRecapPayload | null {
  return currentSessionRecap;
}
