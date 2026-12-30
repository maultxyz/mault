import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { useCopyCommLog } from "@/features/scanner/api/use-copy-comm-log";
import { useCommLog } from "@/features/scanner/api/use-serial";
import { CommLogView } from "@/features/scanner/components/comm-log-view";
import { IconCopy } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function CommLogPanel() {
  const { t } = useTranslation("calibration");
  const { t: tScanner } = useTranslation("scanner");
  const entries = useCommLog();
  const copy = useCopyCommLog(entries);
  return (
    <SettingsSection
      heading={t("commLog.title")}
      description={t("commLog.description")}
      action={
        <Button variant="outline" onClick={() => void copy()}>
          <IconCopy aria-hidden />
          {tScanner("serial.copyCommunication")}
        </Button>
      }
    >
      <CommLogView entries={entries} className="h-72" />
    </SettingsSection>
  );
}
