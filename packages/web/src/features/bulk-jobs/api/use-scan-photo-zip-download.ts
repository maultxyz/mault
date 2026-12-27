import { prepareScanPhotoZipDownload } from "@/features/cards/api/scan-photo-zips";
import { downloadFromUrl } from "@/lib/download";
import { toast } from "@/lib/toast";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function useScanPhotoZipDownload() {
  const { t } = useTranslation("common");
  return useMutation({
    mutationFn: prepareScanPhotoZipDownload,
    onSuccess: ({ path, fileName }) => downloadFromUrl(path, fileName),
    onError: (error) => toast.error(error.message || t("bulkJobs.downloadFailed")),
  });
}
