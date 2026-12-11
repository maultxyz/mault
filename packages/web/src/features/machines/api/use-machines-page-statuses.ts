import { useMachineStatuses } from "@/features/machines/api/use-machine-statuses";
import { useIsRaspberryPiHubEnabled } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { linkedPiHostGuidOfMachine, type MachineStatus } from "@magic-vault/shared";
import { useMemo } from "react";

export function useMachinesPageStatuses(): MachineStatus[] {
  const machines = useMachineStatuses();
  const isRaspberryPiHubEnabled = useIsRaspberryPiHubEnabled();
  return useMemo(
    () =>
      isRaspberryPiHubEnabled
        ? machines.filter((machine) => !linkedPiHostGuidOfMachine(machine.machineId))
        : machines,
    [machines, isRaspberryPiHubEnabled],
  );
}
