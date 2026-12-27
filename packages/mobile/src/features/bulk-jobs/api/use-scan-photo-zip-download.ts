import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/toast-provider";
import { shareScanPhotoZip } from "@/features/cards/lib/share-scan-photo-zip";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useScanPhotoZipDownload() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  return useMutation({
    mutationFn: shareScanPhotoZip,
    onMutate: () => showToast({ message: t("bulkJobs.preparingDownload"), tone: "default" }),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("bulkJobs.downloadFailed"), error, t), tone: "destructive" }),
  });
}
