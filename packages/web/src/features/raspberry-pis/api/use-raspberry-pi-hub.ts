import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useMachineStatuses } from "@/features/machines/api/use-machine-statuses";
import { useLiveRaspberryPiList } from "@/features/raspberry-pis/api/use-raspberry-pis";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import type { RaspberryPiHubEntry } from "@/lib/interfaces/raspberry-pis";
import { useIsSortersPageEnabled } from "@/features/scanner/api/use-sorters-page";
import {
  linkedPiMachineId,
  machinesPageEntries,
  machinesPageEntriesNeedingYouFirst,
  type MachinesPageEntry,
} from "@magic-vault/shared";
import { useMemo, useState } from "react";

export function useIsRaspberryPiHubEnabled(): boolean {
  return useFeatureFlag("sorterHub") && IS_HOSTED_INSTANCE;
}

export function useRaspberryPiHub() {
  const isEnabled = useIsRaspberryPiHubEnabled();
  const query = useLiveRaspberryPiList(isEnabled);
  const machines = useMachineStatuses();
  const entries = useMemo<RaspberryPiHubEntry[]>(
    () =>
      isEnabled
        ? (query.data?.hosts ?? []).map((host) => ({
            host,
            machine: machines.find((machine) => machine.machineId === linkedPiMachineId(host.guid)) ?? null,
          }))
        : [],
    [isEnabled, query.data?.hosts, machines],
  );

  return { isEnabled, entries, canManage: query.data?.canManage ?? false, isLoading: isEnabled && query.isLoading };
}

export function useMachinesPageEntries(): MachinesPageEntry[] {
  const isEnabled = useIsRaspberryPiHubEnabled();
  const query = useLiveRaspberryPiList(isEnabled);
  const machines = useMachineStatuses();
  const hosts = isEnabled ? (query.data?.hosts ?? null) : null;
  const entries = useMemo(() => machinesPageEntries(machines, hosts), [machines, hosts]);
  const ordersNeedingYouFirst = useIsSortersPageEnabled();
  const entryIdsKey = entries.map((entry) => entry.id).sort().join("|");
  const [order, setOrder] = useState({ entryIdsKey: "", ids: [] as string[] });
  if (ordersNeedingYouFirst && order.entryIdsKey !== entryIdsKey) {
    setOrder({ entryIdsKey, ids: machinesPageEntriesNeedingYouFirst(entries).map((entry) => entry.id) });
  }
  return useMemo(
    () =>
      ordersNeedingYouFirst
        ? [...entries].sort((a, b) => order.ids.indexOf(a.id) - order.ids.indexOf(b.id))
        : entries,
    [entries, order.ids, ordersNeedingYouFirst],
  );
}
