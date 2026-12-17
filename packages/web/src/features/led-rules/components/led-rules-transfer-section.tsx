import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { useLedRulesTransfer } from "@/features/led-rules/api/use-led-rules-transfer";
import type { LedRulesTransferSectionProps } from "@/lib/interfaces/led-rules";
import { IconClipboard, IconDownload, IconLoader2, IconUpload } from "@tabler/icons-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

export function LedRulesTransferSection({
  rules,
  gameGuid,
  withSounds,
  canImport,
}: LedRulesTransferSectionProps) {
  const { t } = useTranslation("led-rules");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const transfer = useLedRulesTransfer(rules, gameGuid, withSounds);

  return (
    <SettingsSection heading={t("transfer.heading")} description={t("transfer.description")}>
      <div className="flex flex-wrap gap-1.5 px-3 py-2">
        <Button variant="outline" disabled={!transfer.canExport} onClick={transfer.copy}>
          <IconClipboard />
          {t("transfer.copy")}
        </Button>
        <Button variant="outline" disabled={!transfer.canExport} onClick={transfer.download}>
          <IconDownload />
          {t("transfer.export")}
        </Button>
        <Button
          variant="outline"
          disabled={!canImport || transfer.isImporting}
          onClick={() => fileInputRef.current?.click()}
        >
          {transfer.isImporting ? <IconLoader2 className="animate-spin" /> : <IconUpload />}
          {transfer.isImporting ? t("transfer.importing") : t("transfer.import")}
        </Button>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        aria-label={t("transfer.import")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) transfer.importFile(file);
        }}
      />
    </SettingsSection>
  );
}
