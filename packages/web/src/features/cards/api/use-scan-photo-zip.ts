import { useBilling } from "@/features/billing/api/use-billing";
import { startScanPhotoZip } from "@/features/cards/api/scan-photo-zips";
import { toast } from "@/lib/toast";
import {
  SCAN_PHOTO_ZIP_NAME_MAX_LENGTH,
  scanPhotoZipAccess,
  type ScanPhotoZipRequest,
} from "@magic-vault/shared";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useScanPhotoZip() {
  const { t } = useTranslation("common");
  const { billing } = useBilling();
  const start = useMutation({
    mutationFn: ({ scanIds, name }: ScanPhotoZipRequest) =>
      startScanPhotoZip({ scanIds, name: name.slice(0, SCAN_PHOTO_ZIP_NAME_MAX_LENGTH) }),
    onError: (error) => toast.error(error.message || t("exportFormats.scanPhotosZipFailed")),
  });
  return { ...scanPhotoZipAccess(billing), isStarting: start.isPending, startZip: start.mutate };
}
