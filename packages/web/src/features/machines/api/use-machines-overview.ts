import { useBilling } from "@/features/billing/api/use-billing";
import { fleetQueryOptions } from "@/features/business/api/business";
import { devicesQueryOptions } from "@/features/calibration/api/devices";
import { useOrg } from "@/features/companies/api/use-organization";
import { sendMachineCommand } from "@/features/machines/api/machines";
import { runRaspberryPiScanAction } from "@/features/raspberry-pis/api/raspberry-pis";
import { useMachinesPageEntries } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import type { MachinesCommandVariables } from "@/lib/interfaces/machines";
import { toast } from "@/lib/toast";
import {
  machinesOverview,
  type MachineCommand,
  type MachinesPageEntry,
} from "@magic-vault/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

async function sendEntryCommand(
  { host, machine }: MachinesPageEntry,
  command: MachineCommand,
) {
  if (host) {
    const result = await runRaspberryPiScanAction(
      host.guid,
      command === "resume" ? "resume" : "pause",
    );
    if (!result.success) throw new Error(result.message);
    return;
  }
  if (machine) await sendMachineCommand(machine.machineId, command);
}

export function useMachinesOverview() {
  const { t } = useTranslation("machines");
  const { activeOrg } = useOrg();
  const { billing } = useBilling();
  const entries = useMachinesPageEntries();
  const devices = useQuery(devicesQueryOptions(activeOrg?.id));
  const fleetOptions = fleetQueryOptions(activeOrg?.id);
  const fleet = useQuery({
    ...fleetOptions,
    enabled: !!activeOrg?.id && billing?.fleetHealth === true,
    refetchInterval: false,
  });

  const overview = useMemo(
    () =>
      machinesOverview({
        entries,
        devices: devices.data ?? [],
        otherConnectedDeviceGuids: new Set(
          (fleet.data?.devices ?? [])
            .filter((device) => device.isConnected)
            .map((device) => device.guid),
        ),
      }),
    [entries, devices.data, fleet.data?.devices],
  );

  const commandAll = useMutation({
    mutationFn: async ({ targets, command }: MachinesCommandVariables) => {
      const results = await Promise.allSettled(
        targets.map((entry) => sendEntryCommand(entry, command)),
      );
      return targets
        .filter((_entry, index) => results[index]?.status === "rejected")
        .map((entry) => entry.name);
    },
    onSuccess: (failedNames) => {
      if (failedNames.length > 0) {
        toast.error(
          t("overview.commandFailed", { names: failedNames.join(", ") }),
        );
        return;
      }
      toast.success(t("overview.commandSent"));
    },
  });

  return { overview, devices, fleet, commandAll };
}
