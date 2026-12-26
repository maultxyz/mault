import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { machinesOverview, type MachineCommand, type MachinesPageEntry } from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { devicesQueryOptions } from "@/features/devices/api/devices";
import { fleetQueryOptions } from "@/features/machines/api/fleet";
import { sendMachineCommand } from "@/features/machines/api/machines";
import { billingQueryOptions } from "@/features/org/api/billing";
import { resumeRaspberryPiScan, runRaspberryPiScanAction } from "@/features/raspberry-pis/api/raspberry-pis";
import { useMachinesPageEntries } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useActiveOrgId } from "@/hooks/use-org";
import type { MachinesCommandVariables } from "@/lib/interfaces/machines";

async function sendEntryCommand({ host, machine }: MachinesPageEntry, command: MachineCommand) {
  if (host) {
    const result =
      command === "resume" ? await resumeRaspberryPiScan(host.guid, {}) : await runRaspberryPiScanAction(host.guid, "pause");
    if (!result.success) throw new Error(result.message);
    return;
  }
  if (machine) await sendMachineCommand(machine.machineId, command);
}

export function useMachinesOverview() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const orgId = useActiveOrgId();
  const entries = useMachinesPageEntries();
  const connectedDeviceGuid = useSorter().device?.guid ?? null;
  const devices = useQuery(devicesQueryOptions(orgId));
  const hasFleetHealth = useQuery(billingQueryOptions(orgId)).data?.fleetHealth === true;
  const fleet = useQuery({ ...fleetQueryOptions(orgId), enabled: !!orgId && hasFleetHealth });

  const overview = useMemo(
    () =>
      machinesOverview({
        entries,
        devices: devices.data ?? [],
        otherConnectedDeviceGuids: new Set([
          ...(connectedDeviceGuid ? [connectedDeviceGuid] : []),
          ...(fleet.data?.devices ?? []).filter((device) => device.isConnected).map((device) => device.guid),
        ]),
      }),
    [entries, devices.data, connectedDeviceGuid, fleet.data?.devices],
  );

  const commandAll = useMutation({
    mutationFn: async ({ targets, command }: MachinesCommandVariables) => {
      const results = await Promise.allSettled(targets.map((entry) => sendEntryCommand(entry, command)));
      return targets.filter((_entry, index) => results[index]?.status === "rejected").map((entry) => entry.name);
    },
    onSuccess: (failedNames) =>
      failedNames.length > 0
        ? showToast({ message: t("machines.overview.commandFailed", { names: failedNames.join(", ") }), tone: "destructive" })
        : showToast({ message: t("machines.overview.commandSent"), tone: "success" }),
  });

  return { overview, devices, fleet, hasFleetHealth, connectedDeviceGuid, commandAll };
}
