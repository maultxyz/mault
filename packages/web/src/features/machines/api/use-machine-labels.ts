import { MACHINE_RUN_STATE_DOT_CLASS } from "@/lib/constants/machines";
import { RASPBERRY_PI_HUB_STATUS_DOT_CLASS } from "@/lib/constants/raspberry-pis";
import {
  raspberryPiHubStatus,
  type MachineAttention,
  type MachinesPageEntry,
  type MachineStatus,
} from "@magic-vault/shared";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useMachineLabels() {
  const { t } = useTranslation("machines");

  const attentionLabel = useCallback(
    (attention: MachineAttention) => {
      const binNumbers = attention.binNumbers ?? [];
      if (attention.kind === "binLimit" && binNumbers.length === 0) {
        return t("attention.binLimitUnknown");
      }
      return t(`attention.${attention.kind}`, {
        module: attention.module,
        bins: binNumbers.join(", "),
        count: binNumbers.length,
        name: attention.detail ?? "",
      });
    },
    [t],
  );

  const statusLabel = useCallback(
    (machine: MachineStatus) =>
      machine.attention ? attentionLabel(machine.attention) : t(`runState.${machine.runState}`),
    [attentionLabel, t],
  );

  const entryStatus = useCallback(
    (entry: MachinesPageEntry) => {
      if (entry.host) {
        const statusKey = raspberryPiHubStatus(entry.host, entry.machine);
        return {
          label: entry.machine?.attention ? statusLabel(entry.machine) : t(`hub.status.${statusKey}`),
          dotClass: RASPBERRY_PI_HUB_STATUS_DOT_CLASS[statusKey],
        };
      }
      return entry.machine
        ? { label: statusLabel(entry.machine), dotClass: MACHINE_RUN_STATE_DOT_CLASS[entry.machine.runState] }
        : { label: "", dotClass: MACHINE_RUN_STATE_DOT_CLASS.idle };
    },
    [statusLabel, t],
  );

  return { attentionLabel, statusLabel, entryStatus };
}
