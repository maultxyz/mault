import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  manapoolListingCheckSummary,
  manapoolOrderImportSummary,
  manapoolRemovalSummary,
  manapoolUploadSummary,
  type ManapoolConnectionStatus,
  type ManapoolUploadSummary,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import { invalidateCollectionCards } from "@/features/collections/api/collection-cards";
import { useIsManapoolReleased } from "@/features/business/api/use-marketplace-listings-enabled";
import {
  checkManapoolListings,
  importManapoolOrders,
  manapoolConnectionQueryOptions,
  removeFromManapool,
  uploadToManapool,
} from "@/features/integrations/api/manapool";
import { BUSINESS_OVERVIEW_QUERY_KEY } from "@/lib/constants/business";
import { useActiveOrg } from "@/hooks/use-org";
import { ACTION_SUMMARY_TOAST_TONES } from "@/lib/constants/action-summary";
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
      tone: ACTION_SUMMARY_TOAST_TONES[summary.tone],
    });
  const finish = (
    status: ManapoolConnectionStatus,
    summary: ManapoolUploadSummary,
    changedCollectionGuids: string[] = [],
  ) => {
    queryClient.setQueryData(connectionOptions.queryKey, status);
    void queryClient.invalidateQueries({ queryKey: BUSINESS_OVERVIEW_QUERY_KEY });
    for (const collectionGuid of changedCollectionGuids) invalidateCollectionCards(queryClient, collectionGuid);
    showSummary(summary);
  };
  const upload = useMutation({
    mutationFn: uploadToManapool,
    onSuccess: (result) => {
      finish(result.status, manapoolUploadSummary(result), result.changedCollectionGuids);
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.uploadFailed"), error, t), tone: "destructive" }),
  });
  const remove = useMutation({
    mutationFn: removeFromManapool,
    onSuccess: (result) => finish(result.status, manapoolRemovalSummary(result), result.changedCollectionGuids),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.removeFailed"), error, t), tone: "destructive" }),
  });
  const importOrders = useMutation({
    mutationFn: importManapoolOrders,
    onSuccess: (result) => {
      finish(result.status, manapoolOrderImportSummary(result), result.changedCollectionGuids);
    },
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.importOrdersFailed"), error, t), tone: "destructive" }),
  });
  const checkListings = useMutation({
    mutationFn: checkManapoolListings,
    onSuccess: (result) => finish(result.status, manapoolListingCheckSummary(result), result.changedCollectionGuids),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("settings.manapool.checkListingsFailed"), error, t), tone: "destructive" }),
  });
  return { canUpload: canAct, remove, checkListings, canImportOrders: canAct && !!connection?.canImportOrders, upload, importOrders };
}
