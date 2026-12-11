import { useOrgLocal } from "./use-organization.local";
import { useOrgNeon } from "./use-organization.neon";
import { useLinkedPiLocalSession } from "@/hooks/use-linked-pi-local-session";
import { AUTH_PROVIDER } from "@/lib/constants/auth";
import { LINKED_PI_LOCAL_ORG_ROLE } from "@/lib/constants/raspberry-pis";
import { useMemo } from "react";

const useOrgForAuthProvider =
  AUTH_PROVIDER === "local" ? useOrgLocal : useOrgNeon;

export function useOrg(): ReturnType<typeof useOrgForAuthProvider> {
  const linkedPiLocalSession = useLinkedPiLocalSession();
  const org = useOrgForAuthProvider();
  const { setActiveOrg } = org;
  const linkedPiOrgs = useMemo(
    () =>
      linkedPiLocalSession
        ? [
            {
              id: linkedPiLocalSession.orgId,
              name: linkedPiLocalSession.orgName,
              role: LINKED_PI_LOCAL_ORG_ROLE,
            },
          ]
        : null,
    [linkedPiLocalSession],
  );
  const linkedPiOrg = useMemo(
    () =>
      linkedPiOrgs
        ? {
            orgs: linkedPiOrgs,
            activeOrg: linkedPiOrgs[0],
            isLoading: false,
            setActiveOrg,
          }
        : null,
    [linkedPiOrgs, setActiveOrg],
  );
  return linkedPiOrg ?? org;
}
