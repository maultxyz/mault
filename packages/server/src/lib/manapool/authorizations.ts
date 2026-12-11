import type { ManapoolConnectReturnTarget } from "@magic-vault/shared";
import { MANAPOOL_AUTHORIZATION_TTL_MS } from "../constants/manapool";
import type { ManapoolOAuthConfig, ManapoolPendingAuthorization } from "../interfaces/manapool";
import { createOAuthState, createPkcePair, manapoolAuthorizeUrl } from "./oauth";

const pendingAuthorizations = new Map<string, ManapoolPendingAuthorization>();

function forgetExpiredAuthorizations(now: number): void {
  for (const [state, pending] of pendingAuthorizations) {
    if (pending.expiresAt <= now) pendingAuthorizations.delete(state);
  }
}

export function startManapoolAuthorization(
  config: ManapoolOAuthConfig,
  orgId: string,
  userId: string,
  returnTo: ManapoolConnectReturnTarget,
): string {
  const now = Date.now();
  forgetExpiredAuthorizations(now);
  const state = createOAuthState();
  const { codeVerifier, codeChallenge } = createPkcePair();
  pendingAuthorizations.set(state, {
    orgId,
    userId,
    codeVerifier,
    returnTo,
    expiresAt: now + MANAPOOL_AUTHORIZATION_TTL_MS,
  });
  return manapoolAuthorizeUrl(config, state, codeChallenge);
}

export function takeManapoolAuthorization(state: string): ManapoolPendingAuthorization | null {
  const pending = pendingAuthorizations.get(state) ?? null;
  pendingAuthorizations.delete(state);
  if (!pending || pending.expiresAt <= Date.now()) return null;
  return pending;
}
