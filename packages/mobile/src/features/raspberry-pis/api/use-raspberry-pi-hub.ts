import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { linkedPiMachineId } from "@magic-vault/shared";
import { billingQueryOptions } from "@/features/org/api/billing";
import { raspberryPisQueryOptions } from "@/features/raspberry-pis/api/raspberry-pis";
import { useMachineStatuses } from "@/features/stream/api/use-app-stream";
import { useActiveOrgId } from "@/hooks/use-org";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/config";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";

export function useIsRaspberryPiHubEnabled(): boolean {
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  return IS_HOSTED_INSTANCE && billing.data?.featureFlags?.sorterHub === true;
}

export function useRaspberryPiHub() {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const isEnabled = IS_HOSTED_INSTANCE && billing.data?.featureFlags?.sorterHub === true;
  const query = useQuery({ ...raspberryPisQueryOptions(orgId), enabled: !!orgId && isEnabled });
  const machines = useMachineStatuses();
  const entries = useMemo<RaspberryPiHubEntry[]>(
    () =>
      (query.data?.hosts ?? []).map((host) => ({
        host,
        machine: machines.find((machine) => machine.machineId === linkedPiMachineId(host.guid)) ?? null,
      })),
    [query.data?.hosts, machines],
  );

  return {
    isEnabled,
    isFlagLoading: billing.isLoading,
    entries,
    canManage: query.data?.canManage ?? false,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
