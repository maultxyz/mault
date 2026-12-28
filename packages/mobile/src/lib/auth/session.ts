import { useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";
import { localBackend } from "@/lib/auth/local-backend";
import { neonBackend } from "@/lib/auth/neon-backend";
import {
  APP_SESSION_PATH,
  JWT_REFRESH_MARGIN_MS,
  PROFILE_REFRESH_AFTER_FORBIDDEN_MIN_INTERVAL_MS,
  SECURE_STORE_READ_MAX_FAILURES_WHILE_ACTIVE,
  SECURE_STORE_READ_RETRY_WHILE_ACTIVE_MS,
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
let pendingRestore: Promise<void> | null = null;
let sessionTokenKeptSignedIn: string | null = null;
let profileRefreshedAfterForbiddenAt = 0;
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
  if (!user) {
    if (isCachedJwtFromStorage) return false;
    if (cachedJwt?.token === token) cachedJwt = null;
    if (await isRejectedSessionUnrecoverable()) return false;
    throw new Error("The API refused a valid session");
  }
  const orgs = organizations ?? [];
  writeKvJson(SESSION_PROFILE_KEY, { user, organizations: orgs } satisfies CachedSessionProfile);
  applySignedInProfile({ user, organizations: orgs });
  if (sessionToken) void keepAppSessionSignedIn(sessionToken, token);
  return true;
}

async function keepAppSessionSignedIn(forSessionToken: string, accessToken: string): Promise<void> {
  if (sessionTokenKeptSignedIn === forSessionToken) return;
  sessionTokenKeptSignedIn = forSessionToken;
  const wasKept = await fetch(`${API_BASE}${APP_SESSION_PATH}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ sessionToken: forSessionToken }),
  }).then(
    (response) => response.ok,
    () => false,
  );
  if (!wasKept && sessionTokenKeptSignedIn === forSessionToken) sessionTokenKeptSignedIn = null;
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

export function restoreSession(): Promise<void> {
  pendingRestore ??= restoreStoredSession().finally(() => {
    pendingRestore = null;
  });
  return pendingRestore;
}

export async function restoreSessionInBackground(): Promise<void> {
  if (snapshot.status !== "loading") return;
  await Promise.race([restoreSession(), delay(SESSION_RESTORE_RETRY_MAX_MS)]);
}

function waitForRetryOrAppActive(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      clearTimeout(timer);
      subscription.remove();
      resolve();
    };
    const timer = setTimeout(finish, ms);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") finish();
    });
  });
}

function sessionRestoreRetryDelayMs(attempt: number): number {
  return Math.min(SESSION_RESTORE_RETRY_MIN_MS * 2 ** attempt, SESSION_RESTORE_RETRY_MAX_MS);
}

async function readStoredSessionTokens(): Promise<[string | null, string | null]> {
  let failuresWhileActive = 0;
  for (let attempt = 0; ; attempt++) {
    try {
      return await Promise.all([
        readSecure(SESSION_TOKEN_KEY),
        readSecure(ACCESS_TOKEN_KEY).catch(() => null),
      ]);
    } catch (error) {
      console.warn("Reading the stored session failed", error);
      if (AppState.currentState === "active") failuresWhileActive += 1;
      if (failuresWhileActive >= SECURE_STORE_READ_MAX_FAILURES_WHILE_ACTIVE) return [null, null];
      await waitForRetryOrAppActive(
        failuresWhileActive > 0 ? SECURE_STORE_READ_RETRY_WHILE_ACTIVE_MS : sessionRestoreRetryDelayMs(attempt),
      );
    }
  }
}

async function restoreStoredSession(): Promise<void> {
  const [storedSessionToken, storedAccessToken] = await readStoredSessionTokens();
  sessionToken = storedSessionToken;
  if (!sessionToken) {
    writeKv(SESSION_PROFILE_KEY, null);
    clearStoredAccessToken();
    setSnapshot({ status: "signed-out" });
    return;
  }
  const restoredSessionToken = sessionToken;
  void writeSecure(SESSION_TOKEN_KEY, restoredSessionToken).catch(() => undefined);
  restoreStoredAccessToken(sessionToken, storedAccessToken);
  const cachedProfile = readCachedSessionProfile();
  if (cachedProfile) applySignedInProfile(cachedProfile);
  for (let attempt = 0; ; attempt++) {
    if (sessionToken !== restoredSessionToken) return;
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
      await waitForRetryOrAppActive(sessionRestoreRetryDelayMs(attempt));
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

export function refreshProfileAfterForbidden(): void {
  if (Date.now() - profileRefreshedAfterForbiddenAt < PROFILE_REFRESH_AFTER_FORBIDDEN_MIN_INTERVAL_MS) return;
  profileRefreshedAfterForbiddenAt = Date.now();
  void refreshOrganizations().catch(() => undefined);
}

export async function refreshOrganizations(): Promise<void> {
  if (snapshot.status === "signed-in") await loadProfile();
}
