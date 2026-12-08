import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { sendMachineCommand } from "@/features/machines/api/machines";
import type { MachineCommandVariables } from "@/lib/interfaces/machines";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useMachineCommand() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  return useMutation({
    mutationFn: ({ machine, command }: MachineCommandVariables) => sendMachineCommand(machine.machineId, command),
    onError: (error) => showToast({ message: errorMessageWithReason(t("machines.controls.failed"), error, t), tone: "destructive" }),
  });
}
