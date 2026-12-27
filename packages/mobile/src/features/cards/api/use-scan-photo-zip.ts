import { SCAN_PHOTO_ZIP_NAME_MAX_LENGTH, scanPhotoZipAccess } from "@magic-vault/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { startScanPhotoZip } from "@/features/cards/api/scan-photo-zips";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { errorMessageWithReason } from "@/lib/error-reason";
import type { ScanPhotoZipOptions } from "@/lib/interfaces/cards";

export function useScanPhotoZip({ exportName, onStarted }: ScanPhotoZipOptions) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const billing = useQuery(billingQueryOptions(useActiveOrgId()));
  const start = useMutation({
    mutationFn: (scanIds: string[]) =>
      startScanPhotoZip({ scanIds, name: exportName.slice(0, SCAN_PHOTO_ZIP_NAME_MAX_LENGTH) }),
    onSuccess: onStarted,
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("export.scanPhotosZipFailed"), error, t), tone: "destructive" }),
  });
  return { ...scanPhotoZipAccess(billing.data), isStarting: start.isPending, startZip: start.mutate };
}
