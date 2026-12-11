import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { manapoolOrderImportSummary, manapoolUploadSummary, type ManapoolUploadSummary } from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { useIsManapoolReleased } from "@/features/business/api/use-marketplace-listings-enabled";
import { importManapoolOrders, manapoolConnectionQueryOptions, uploadToManapool } from "@/features/integrations/api/manapool";
import { useActiveOrg } from "@/hooks/use-org";
import { MANAPOOL_UPLOAD_TOAST_TONES } from "@/lib/constants/manapool";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useManapoolActions() {
  const { t, i18n } = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const orgId = useActiveOrg()?.id ?? null;
  const connectionOptions = manapoolConnectionQueryOptions(orgId, useIsManapoolReleased());
  const status = useQuery(connectionOptions);
  const connection = status.data?.connection ?? null;
  const canAct = !!connection && !!status.data?.canManage;
  const showSummary = (summary: ManapoolUploadSummary) =>
    showToast({
      message: summary.notices
        .map(({ key, count }) =>
          t(
            `settings.manapool.${key}`,
            count === undefined ? {} : { count, formattedCount: count.toLocaleString(i18n.language) },
          ),
        )
        .join(" "),
      tone: MANAPOOL_UPLOAD_TOAST_TONES[summary.tone],
    });
  const upload = useMutation({
    mutationFn: uploadToManapool,
    onSuccess: (result) => {
      queryClient.setQueryData(connectionOptions.queryKey, result.status);
      showSummary(manapoolUploadSummary(result));
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.uploadFailed"), error, t), tone: "destructive" }),
  });
  const importOrders = useMutation({
    mutationFn: importManapoolOrders,
    onSuccess: (result) => {
      queryClient.setQueryData(connectionOptions.queryKey, result.status);
      showSummary(manapoolOrderImportSummary(result));
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.importOrdersFailed"), error, t), tone: "destructive" }),
  });
  return { canUpload: canAct, canImportOrders: canAct && !!connection?.canImportOrders, upload, importOrders };
}
