import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { localBackend } from "@/lib/auth/local-backend";
import { neonBackend } from "@/lib/auth/neon-backend";
import {
  JWT_REFRESH_MARGIN_MS,
  SESSION_RESTORE_RETRY_MAX_MS,
  SESSION_RESTORE_RETRY_MIN_MS,
} from "@/lib/constants/auth";
import { API_BASE, AUTH_PROVIDER } from "@/lib/constants/config";
import {
  ACCESS_TOKEN_KEY,
  ACTIVE_ORG_KEY,
  SESSION_PROFILE_KEY,
  SESSION_TOKEN_KEY,
} from "@/lib/constants/storage-keys";
import type {
  CachedJwt,
  StoredAccessToken,
  CachedSessionProfile,
  SessionSnapshot,
  SessionUser,
  SignedOutReason,
  SignInResult,
  UserOrganization,
} from "@/lib/interfaces/auth";
import { jwtExpiresAt, NEON_SOCIAL_PROVIDERS, type NeonSocialProvider, type Result } from "@magic-vault/shared";
import { readKv, readKvJson, writeKv, writeKvJson } from "@/lib/storage/kv";
import { delay } from "@/lib/delay";
import { readSecure, writeSecure } from "@/lib/storage/secure";

const backend = AUTH_PROVIDER === "local" ? localBackend : neonBackend;

const socialSignInProvidersInPlatformOrder: readonly NeonSocialProvider[] =
  Platform.OS === "ios"
    ? ["apple", ...NEON_SOCIAL_PROVIDERS.filter((provider) => provider !== "apple")]
    : NEON_SOCIAL_PROVIDERS;

export const SOCIAL_SIGN_IN_PROVIDERS: readonly NeonSocialProvider[] = backend.signInWithSocialProvider
  ? socialSignInProvidersInPlatformOrder
  : [];

let snapshot: SessionSnapshot = {
  status: "loading",
  user: null,
  organizations: [],
  activeOrgId: readKv(ACTIVE_ORG_KEY),
  signedOutReason: null,
};
let sessionToken: string | null = null;
let cachedJwt: CachedJwt | null = null;
let isCachedJwtFromStorage = false;
let pendingJwt: Promise<string | null> | null = null;
const listeners = new Set<() => void>();

function setSnapshot(next: Partial<SessionSnapshot>): void {
  snapshot = { ...snapshot, ...next };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeToSession(listener: () => void): () => void {
  return subscribe(listener);
}

export function getSessionSnapshot(): SessionSnapshot {
  return snapshot;
}

export function useSession(): SessionSnapshot {
  return useSyncExternalStore(subscribe, getSessionSnapshot);
}

function storeAccessToken(forSessionToken: string, jwt: string): void {
  void writeSecure(
    ACCESS_TOKEN_KEY,
    JSON.stringify({ sessionToken: forSessionToken, jwt } satisfies StoredAccessToken),
  ).catch(() => {});
}

function clearStoredAccessToken(): void {
  void writeSecure(ACCESS_TOKEN_KEY, null).catch(() => {});
}

function restoreStoredAccessToken(forSessionToken: string, raw: string | null): void {
  if (!raw || cachedJwt) return;
  try {
    const stored = JSON.parse(raw) as Partial<StoredAccessToken>;
    const expiresAt = typeof stored.jwt === "string" ? jwtExpiresAt(stored.jwt) : null;
    if (
      typeof stored.jwt !== "string" ||
      stored.sessionToken !== forSessionToken ||
      expiresAt === null ||
      expiresAt - JWT_REFRESH_MARGIN_MS <= Date.now()
    ) {
      return;
    }
    cachedJwt = { token: stored.jwt, expiresAt };
    isCachedJwtFromStorage = true;
  } catch {}
}

export async function getAccessToken(): Promise<string | null> {
  if (!sessionToken) return null;
  if (cachedJwt && cachedJwt.expiresAt - JWT_REFRESH_MARGIN_MS > Date.now()) {
    return cachedJwt.token;
  }
  if (!pendingJwt) {
    const token = sessionToken;
    pendingJwt = backend
      .accessToken(token)
      .then((jwt) => {
        cachedJwt = jwt
          ? { token: jwt, expiresAt: jwtExpiresAt(jwt) ?? Date.now() + JWT_REFRESH_MARGIN_MS * 2 }
          : null;
        isCachedJwtFromStorage = false;
        if (jwt && sessionToken === token) storeAccessToken(token, jwt);
        return jwt;
      })
      .finally(() => {
        pendingJwt = null;
      });
  }
  return pendingJwt;
}

export async function refreshAccessTokenRejectedByApi(rejectedToken: string): Promise<string | null> {
  if (cachedJwt?.token === rejectedToken) {
    cachedJwt = null;
    isCachedJwtFromStorage = false;
    clearStoredAccessToken();
  }
  const refreshedToken = await getAccessToken();
  return refreshedToken && refreshedToken !== rejectedToken ? refreshedToken : null;
}

export function getSessionToken(): string | null {
  return sessionToken;
}

export function getActiveOrgId(): string | null {
  return snapshot.activeOrgId;
}

async function fetchMe<T>(path: string, token: string): Promise<T | null> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`${path} failed (${response.status})`);
  const body = (await response.json()) as Result<T>;
  return body.success ? (body.data ?? null) : null;
}

function pickActiveOrg(orgs: UserOrganization[]): string | null {
  const stored = snapshot.activeOrgId;
  if (stored && orgs.some((org) => org.id === stored)) return stored;
  return orgs[0]?.id ?? null;
}

async function loadProfile(): Promise<boolean> {
  const sessionTokenAtStart = sessionToken;
  const token = await getAccessToken();
  if (sessionToken !== sessionTokenAtStart) return true;
  if (!token) return false;
  const [user, organizations] = await Promise.all([
    fetchMe<SessionUser>("/api/me", token),
    fetchMe<UserOrganization[]>("/api/me/organizations", token),
  ]);
  if (sessionToken !== sessionTokenAtStart) return true;
  if (!user) return false;
  const orgs = organizations ?? [];
  writeKvJson(SESSION_PROFILE_KEY, { user, organizations: orgs } satisfies CachedSessionProfile);
  applySignedInProfile({ user, organizations: orgs });
  return true;
}

function applySignedInProfile(profile: CachedSessionProfile): void {
  const activeOrgId = pickActiveOrg(profile.organizations);
  writeKv(ACTIVE_ORG_KEY, activeOrgId);
  setSnapshot({
    status: "signed-in",
    user: profile.user,
    organizations: profile.organizations,
    activeOrgId,
    signedOutReason: null,
  });
}

function readCachedSessionProfile(): CachedSessionProfile | null {
  const profile = readKvJson<CachedSessionProfile | null>(SESSION_PROFILE_KEY, null);
  return profile?.user?.id && Array.isArray(profile.organizations) ? profile : null;
}

function clearLocalSession(signedOutReason: SignedOutReason | null = null): void {
  sessionToken = null;
  cachedJwt = null;
  isCachedJwtFromStorage = false;
  clearStoredAccessToken();
  writeKv(SESSION_PROFILE_KEY, null);
  void writeSecure(SESSION_TOKEN_KEY, null).catch((error: unknown) =>
    console.warn("Clearing the stored session failed", error),
  );
  setSnapshot({ status: "signed-out", user: null, organizations: [], signedOutReason });
}

export async function restoreSession(): Promise<void> {
  const [storedSessionToken, storedAccessToken] = await Promise.all([
    readSecure(SESSION_TOKEN_KEY),
    readSecure(ACCESS_TOKEN_KEY),
  ]);
  sessionToken = storedSessionToken;
  if (!sessionToken) {
    writeKv(SESSION_PROFILE_KEY, null);
    clearStoredAccessToken();
    setSnapshot({ status: "signed-out" });
    return;
  }
  restoreStoredAccessToken(sessionToken, storedAccessToken);
  const cachedProfile = readCachedSessionProfile();
  if (cachedProfile) applySignedInProfile(cachedProfile);
  for (let attempt = 0; ; attempt++) {
    try {
      if (!(await loadProfile())) {
        if (isCachedJwtFromStorage) {
          isCachedJwtFromStorage = false;
          cachedJwt = null;
          clearStoredAccessToken();
          continue;
        }
        clearLocalSession("session-expired");
      }
      return;
    } catch (error) {
      console.warn("Session restore failed, retrying", error);
      await delay(
        Math.min(
          SESSION_RESTORE_RETRY_MIN_MS * 2 ** attempt,
          SESSION_RESTORE_RETRY_MAX_MS,
        ),
      );
    }
  }
}

async function startSession(
  result: { sessionToken: string } | { error: string },
): Promise<SignInResult> {
  if ("error" in result) return { error: result.error };
  sessionToken = result.sessionToken;
  cachedJwt = null;
  isCachedJwtFromStorage = false;
  try {
    await writeSecure(SESSION_TOKEN_KEY, sessionToken);
  } catch (error) {
    console.warn("Saving the session failed", error);
    clearLocalSession();
    return { error: "storage" };
  }
  try {
    if (!(await getAccessToken())) {
      clearLocalSession();
      return { error: "session-rejected" };
    }
    if (await loadProfile()) return {};
  } catch {
    clearLocalSession();
    return { error: "network" };
  }
  clearLocalSession();
  return { error: "profile" };
}

export async function signIn(email: string, password: string): Promise<SignInResult> {
  return startSession(await backend.signIn(email.trim(), password));
}

export async function signUp(name: string, email: string, password: string): Promise<SignInResult> {
  return startSession(await backend.signUp(name.trim(), email.trim(), password));
}

export async function signInWithSocialProvider(provider: NeonSocialProvider): Promise<SignInResult> {
  if (!backend.signInWithSocialProvider) return { error: "social" };
  return startSession(await backend.signInWithSocialProvider(provider));
}

export async function signOut(): Promise<void> {
  const token = sessionToken;
  clearLocalSession();
  if (token) await backend.signOut(token);
}

export async function isRejectedSessionUnrecoverable(): Promise<boolean> {
  if (!sessionToken) return false;
  if (AUTH_PROVIDER === "local") return true;
  return (await getAccessToken()) === null;
}

export async function signOutBecause(signedOutReason: SignedOutReason): Promise<void> {
  const token = sessionToken;
  if (!token) return;
  clearLocalSession(signedOutReason);
  await backend.signOut(token);
}

export function setActiveOrg(orgId: string): void {
  writeKv(ACTIVE_ORG_KEY, orgId);
  setSnapshot({ activeOrgId: orgId });
}

export async function refreshOrganizations(): Promise<void> {
  if (snapshot.status === "signed-in") await loadProfile();
}
