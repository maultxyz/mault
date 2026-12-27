import { PlanLockTag } from "@/components/plan-lock-tag";
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { ExportFormatMenuItems } from "@/features/csv-export-templates/components/export-format-menu-items";
import type { CardExportMenuItemsProps } from "@/lib/interfaces/cards";
import { useTranslation } from "react-i18next";

export function CardExportMenuItems({
  adapters,
  offersPhotoZip,
  isPhotoZipLocked,
  onExportCsv,
  onExportPhotos,
}: CardExportMenuItemsProps) {
  const { t } = useTranslation("common");
  return (
    <>
      <ExportFormatMenuItems adapters={adapters} onSelect={onExportCsv} />
      {offersPhotoZip && (
        <>
          {adapters.length > 0 && <DropdownMenuSeparator />}
          <DropdownMenuItem disabled={isPhotoZipLocked} onClick={onExportPhotos}>
            {t("exportFormats.scanPhotosZip")}
            {isPhotoZipLocked && (
              <PlanLockTag label={t("exportFormats.scanPhotosZipLocked")} className="ml-auto" />
            )}
          </DropdownMenuItem>
        </>
      )}
    </>
  );
}
