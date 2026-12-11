import { API_BASE } from "@/lib/constants/api";
import { LINKED_PI_LOCAL_CALIBRATION_CONTEXT_API } from "@/lib/constants/raspberry-pis";
import type { LinkedPiLocalCalibrationContextResponse } from "@/lib/interfaces/raspberry-pis";
import type { PiLinkLocalCalibrationContext } from "@magic-vault/shared";

let session: PiLinkLocalCalibrationContext | null = null;
let pending: Promise<PiLinkLocalCalibrationContext | null> | null = null;
const listeners = new Set<() => void>();

export function getLinkedPiLocalSession(): PiLinkLocalCalibrationContext | null {
  return session;
}

export function isLinkedPiLocalSession(): boolean {
  return session !== null;
}

export function setLinkedPiLocalSession(next: PiLinkLocalCalibrationContext | null): void {
  session = next;
  for (const listener of listeners) listener();
}

export function subscribeLinkedPiLocalSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function fetchLinkedPiLocalCalibrationContext(): Promise<PiLinkLocalCalibrationContext | null> {
  const response = await fetch(`${API_BASE}${LINKED_PI_LOCAL_CALIBRATION_CONTEXT_API}`, {
    cache: "no-store",
  });
  if (!response.ok) return null;
  const result = (await response.json()) as LinkedPiLocalCalibrationContextResponse;
  return result.success && result.data ? result.data : null;
}

export function loadLinkedPiLocalSession(): Promise<PiLinkLocalCalibrationContext | null> {
  if (session) return Promise.resolve(session);
  if (!pending) {
    pending = fetchLinkedPiLocalCalibrationContext()
      .catch(() => null)
      .then((context) => {
        pending = null;
        if (context) setLinkedPiLocalSession(context);
        return context;
      });
  }
  return pending;
}
