import { useBilling } from "@/features/billing/api/use-billing";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useMachineStatuses } from "@/features/machines/api/use-machine-statuses";
import { useLiveRaspberryPiList } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";
import { linkedPiMachineId } from "@magic-vault/shared";
import { useMemo } from "react";

export function useIsRaspberryPiHubEnabled(): boolean {
  return useFeatureFlag("sorterHub") && IS_HOSTED_INSTANCE;
}

export function useRaspberryPiHub() {
  const { billing } = useBilling();
  const isEnabled = useIsRaspberryPiHubEnabled();
  const query = useLiveRaspberryPiList(isEnabled);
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
    isFlagLoading: !billing,
    entries,
    canManage: query.data?.canManage ?? false,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
