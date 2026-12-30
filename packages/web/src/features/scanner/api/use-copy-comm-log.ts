import { useStationToast } from "@/features/scanner/api/use-station-toast";
import { formatCommLog, type CommLogEntry } from "@magic-vault/shared";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

export function useCopyCommLog(entries: CommLogEntry[]): () => Promise<void> {
  const { t } = useTranslation("scanner");
  const toast = useStationToast();
  return useCallback(async () => {
    if (entries.length === 0) {
      toast.error(t("serial.commLogEmpty"));
      return;
    }
    try {
      await navigator.clipboard.writeText(formatCommLog(entries));
      toast.success(t("serial.commLogCopied"));
    } catch {
      toast.error(t("serial.commLogCopyFailed"));
    }
  }, [entries, toast, t]);
}
