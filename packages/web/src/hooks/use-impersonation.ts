import { startImpersonation, stopImpersonation } from "@/lib/api/admin";
import {
  getImpersonationState,
  openAppAsImpersonatedUser,
  openAppAsSelf,
  prepareToLeaveImpersonation,
  setImpersonationOrgId,
  subscribeImpersonation,
} from "@/lib/auth/impersonation";
import { useMemo, useSyncExternalStore } from "react";

async function start(userId: string, preferredOrgId: string | null) {
  const result = await startImpersonation(userId);
  if (!result.success || !result.data) {
    throw new Error(result.message || "Failed to start impersonation.");
  }
  openAppAsImpersonatedUser(result.data, preferredOrgId);
}

async function stop() {
  if (!getImpersonationState()) return;
  prepareToLeaveImpersonation();
  try {
    await stopImpersonation();
  } catch (err) {
    console.error("Failed to close out impersonation session:", err);
  } finally {
    openAppAsSelf();
  }
}

export function useImpersonation() {
  const state = useSyncExternalStore(
    subscribeImpersonation,
    getImpersonationState,
  );

  return useMemo(
    () => ({
      isImpersonating: !!state,
      impersonatedUser: state?.user ?? null,
      orgs: state?.orgs ?? [],
      activeOrgId: state?.activeOrgId ?? null,
      activeOrgRole:
        state?.orgs.find((org) => org.id === state.activeOrgId)?.role ?? null,
      setActiveOrgId: setImpersonationOrgId,
      start,
      stop,
    }),
    [state],
  );
}
