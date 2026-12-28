import { HARDWARE_BLOCKED_WHILE_IMPERSONATING_ERROR } from "@/lib/constants/auth";
import { ADMIN_ORGANIZATIONS_PATH, HOME_PATH } from "@/lib/constants/nav";
import {
  IMPERSONATION_ENDED_STORAGE_KEY as ENDED_STORAGE_KEY,
  IMPERSONATION_STORAGE_KEY as STORAGE_KEY,
} from "@/lib/constants/storage-keys";
import type { ImpersonationState } from "@/lib/interfaces/auth";
import type { ImpersonationSession } from "@magic-vault/shared";

function readInitialState(): ImpersonationState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const stored = JSON.parse(raw) as ImpersonationState;
    if (Date.parse(stored.expiresAt) > Date.now()) return stored;
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.setItem(ENDED_STORAGE_KEY, "1");
    return null;
  } catch {
    return null;
  }
}

let state: ImpersonationState | null = readInitialState();
let isSwitchingAccount = false;
const listeners = new Set<() => void>();

function removeStoredState() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}

function notify() {
  for (const listener of listeners) listener();
}

export function getImpersonationState(): ImpersonationState | null {
  return state;
}

export function isImpersonating(): boolean {
  return state !== null;
}

export function assertHardwareAllowedWhileImpersonating() {
  if (state) throw new Error(HARDWARE_BLOCKED_WHILE_IMPERSONATING_ERROR);
}

export function subscribeImpersonation(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function openAppAsImpersonatedUser(
  session: ImpersonationSession,
  preferredOrgId: string | null,
) {
  const activeOrg =
    session.orgs.find((org) => org.id === preferredOrgId) ?? session.orgs[0];
  const nextState: ImpersonationState = {
    token: session.token,
    expiresAt: session.expiresAt,
    user: session.user,
    orgs: session.orgs,
    activeOrgId: activeOrg?.id ?? null,
    allowsEdits: session.allowsEdits,
  };
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  isSwitchingAccount = true;
  window.location.assign(HOME_PATH);
}

export function prepareToLeaveImpersonation() {
  isSwitchingAccount = true;
}

export function openAppAsSelf() {
  isSwitchingAccount = true;
  removeStoredState();
  window.location.assign(ADMIN_ORGANIZATIONS_PATH);
}

export function leaveEndedImpersonation() {
  if (!state || isSwitchingAccount) return;
  try {
    sessionStorage.setItem(ENDED_STORAGE_KEY, "1");
  } catch {}
  openAppAsSelf();
}

export function hasImpersonationEndedNotice(): boolean {
  try {
    return sessionStorage.getItem(ENDED_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function clearImpersonationEndedNotice() {
  try {
    sessionStorage.removeItem(ENDED_STORAGE_KEY);
  } catch {}
}

export function setImpersonationOrgId(orgId: string) {
  if (!state) return;
  state = { ...state, activeOrgId: orgId };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  notify();
}

export function clearImpersonation() {
  if (!state) return;
  state = null;
  removeStoredState();
  notify();
}
