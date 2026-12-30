import { formatCommLog } from "@magic-vault/shared";
import * as Clipboard from "expo-clipboard";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-provider";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useSorterCommLog } from "@/features/sorter/api/use-sorter";
import { CommLog } from "@/features/sorter/components/comm-log";

export function CommLogSection() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const entries = useSorterCommLog();
  const copy = async () => {
    if (entries.length === 0) {
      showToast({ message: t("sorter.commLogEmpty"), tone: "destructive" });
      return;
    }
    try {
      await Clipboard.setStringAsync(formatCommLog(entries));
      showToast({ message: t("calibration.connection.commLogCopied"), tone: "success" });
    } catch {
      showToast({ message: t("calibration.connection.commLogCopyFailed"), tone: "destructive" });
    }
  };
  return (
    <SettingsSection
      title={t("calibration.connection.commLogTitle")}
      description={t("calibration.connection.commLogDescription")}
    >
      <CommLog />
      <Button
        size="sm"
        variant="secondary"
        icon="copy"
        label={t("calibration.connection.commLogCopy")}
        onPress={() => void copy()}
      />
    </SettingsSection>
  );
}
