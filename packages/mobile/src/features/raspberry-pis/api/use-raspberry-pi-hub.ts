import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  linkedPiMachineId,
  machinesPageEntries,
  machinesPageEntriesNeedingYouFirst,
  type MachinesPageEntry,
} from "@magic-vault/shared";
import { useIsSortersPageEnabled } from "@/features/machines/api/use-sorter-attention-help";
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

function useLinkedPiHosts() {
  const orgId = useActiveOrgId();
  const isEnabled = useIsRaspberryPiHubEnabled();
  const query = useQuery({ ...raspberryPisQueryOptions(orgId), enabled: !!orgId && isEnabled });
  return { isEnabled, hosts: isEnabled ? (query.data?.hosts ?? null) : null };
}

export function useRaspberryPiHub() {
  const { hosts } = useLinkedPiHosts();
  const machines = useMachineStatuses();
  const entries = useMemo<RaspberryPiHubEntry[]>(
    () =>
      (hosts ?? []).map((host) => ({
        host,
        machine: machines.find((machine) => machine.machineId === linkedPiMachineId(host.guid)) ?? null,
      })),
    [hosts, machines],
  );
  return { entries };
}

export function useMachinesPageEntries(): MachinesPageEntry[] {
  const { hosts } = useLinkedPiHosts();
  const machines = useMachineStatuses();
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
