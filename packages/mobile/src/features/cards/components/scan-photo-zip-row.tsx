import { useTranslation } from "react-i18next";
import { ListRow } from "@/components/ui/list-row";
import type { ScanPhotoZipRowProps } from "@/lib/interfaces/cards";

export function ScanPhotoZipRow({ isPlanLocked, disabled, onPress }: ScanPhotoZipRowProps) {
  const { t } = useTranslation();
  return (
    <ListRow
      icon="download"
      title={t("export.scanPhotosZip")}
      subtitle={isPlanLocked ? t("export.scanPhotosZipLocked") : undefined}
      disabled={isPlanLocked || disabled}
      onPress={onPress}
    />
  );
}
