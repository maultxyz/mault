import { businessKeys } from "@/features/business/api/business";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { invalidateCollectionCards } from "@/features/collections/lib/card-page-cache";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { storageLocationKeys } from "@/features/storage/api/storage-locations";
import { toast } from "@/lib/toast";
import {
  MANAPOOL_CONNECT_RESULT_PARAM,
  manapoolListingCheckSummary,
  manapoolOrderImportSummary,
  manapoolRemovalSummary,
  manapoolUploadSummary,
  toManapoolConnectResult,
  type ManapoolConnectionStatus,
  type ManapoolUploadSummary,
  type Result,
} from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import {
  checkManapoolListings,
  disconnectManapool,
  importManapoolOrders,
  manapoolConnectionQueryOptions,
  removeFromManapool,
  manapoolKeys,
  startManapoolAuthorization,
  uploadToManapool,
} from "./manapool";

function dataOrThrow<T>(result: Result<T>, fallbackMessage: string): T {
  if (!result.success || !result.data) {
    throw new Error(result.message || fallbackMessage);
  }
  return result.data;
}

export function useIsManapoolReleased(): boolean {
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const isFlagOn = useFeatureFlag("manapoolSync");
  return canListOnMarketplaces && isFlagOn;
}

function useManapoolStatusQuery() {
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const connectionOptions = manapoolConnectionQueryOptions(activeOrg?.id, useIsManapoolReleased());
  const query = useQuery(connectionOptions);
  const setStatus = (status: ManapoolConnectionStatus) =>
    queryClient.setQueryData(connectionOptions.queryKey, status);
  return { query, setStatus };
}

export function useManapoolConnection() {
  const { t } = useTranslation("integrations");
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const queryClient = useQueryClient();
  const { query, setStatus } = useManapoolStatusQuery();
  const [searchParams, setSearchParams] = useSearchParams();
  const connectResult = toManapoolConnectResult(searchParams.get(MANAPOOL_CONNECT_RESULT_PARAM));

  useEffect(() => {
    if (!connectResult) return;
    const message = t(`manapool.connectResults.${connectResult}`);
    if (connectResult === "connected") toast.success(message);
    else toast.error(message);
    void queryClient.invalidateQueries({ queryKey: manapoolKeys.connection(orgId) });
    setSearchParams(
      (params) => {
        params.delete(MANAPOOL_CONNECT_RESULT_PARAM);
        return params;
      },
      { replace: true },
    );
  }, [connectResult, orgId, queryClient, setSearchParams, t]);

  const connect = useMutation({
    mutationFn: async () =>
      dataOrThrow(
        await startManapoolAuthorization({ returnTo: "web" }),
        t("manapool.connectFailed"),
      ),
    onSuccess: ({ authorizeUrl }) => window.location.assign(authorizeUrl),
    onError: (err) => toast.error(err.message),
  });

  const disconnect = useMutation({
    mutationFn: async () =>
      dataOrThrow(await disconnectManapool(), t("manapool.disconnectFailed")),
    onSuccess: (status) => {
      setStatus(status);
      toast.success(t("manapool.disconnected"));
    },
    onError: (err) => toast.error(err.message),
  });

  return { ...query, connect, disconnect };
}

export function useManapoolActions() {
  const { t, i18n } = useTranslation("business");
  const { activeOrg } = useOrg();
  const queryClient = useQueryClient();
  const { query, setStatus } = useManapoolStatusQuery();
  const finish = (
    status: ManapoolConnectionStatus,
    summary: ManapoolUploadSummary,
    changedCollectionGuids: string[] = [],
  ) => {
    setStatus(status);
    void queryClient.invalidateQueries({ queryKey: businessKeys.overview(activeOrg?.id) });
    void queryClient.invalidateQueries({ queryKey: businessKeys.marketplacePriceUpdates(activeOrg?.id) });
    if (changedCollectionGuids.length > 0) {
      void queryClient.invalidateQueries({ queryKey: storageLocationKeys.root() });
      for (const collectionGuid of changedCollectionGuids) invalidateCollectionCards(queryClient, collectionGuid);
    }
    showSummary(summary);
  };
  const connection = query.data?.connection ?? null;
  const canAct = !!connection && !!query.data?.canManage;
  const numberFormat = new Intl.NumberFormat(i18n.language);

  const showSummary = (summary: ManapoolUploadSummary) => {
    const [title, ...details] = summary.notices.map(({ key, count }) =>
      t(`manapool.${key}`, count === undefined ? {} : { count, formattedCount: numberFormat.format(count) }),
    );
    const description = details.join(" ") || undefined;
    if (summary.tone === "error") toast.error(title, { description });
    else if (summary.tone === "success") toast.success(title, { description });
    else toast.info(title, { description });
  };

  const upload = useMutation({
    mutationFn: async (scanIds: string[] | null) =>
      dataOrThrow(await uploadToManapool(scanIds ? { scanIds } : {}), t("manapool.uploadFailed")),
    onSuccess: (result) => {
      finish(result.status, manapoolUploadSummary(result), result.changedCollectionGuids);
    },
    onError: (err) => toast.error(err.message),
  });

  const remove = useMutation({
    mutationFn: async (scanIds: string[]) =>
      dataOrThrow(await removeFromManapool({ scanIds }), t("manapool.removeFailed")),
    onSuccess: (result) => {
      finish(result.status, manapoolRemovalSummary(result), result.changedCollectionGuids);
    },
    onError: (err) => toast.error(err.message),
  });

  const importOrders = useMutation({
    mutationFn: async () =>
      dataOrThrow(await importManapoolOrders(), t("manapool.importOrdersFailed")),
    onSuccess: (result) => {
      finish(result.status, manapoolOrderImportSummary(result), result.changedCollectionGuids);
    },
    onError: (err) => toast.error(err.message),
  });

  const checkListings = useMutation({
    mutationFn: async () =>
      dataOrThrow(await checkManapoolListings(), t("manapool.checkListingsFailed")),
    onSuccess: (result) => {
      finish(result.status, manapoolListingCheckSummary(result), result.changedCollectionGuids);
    },
    onError: (err) => toast.error(err.message),
  });

  return {
    canUpload: canAct,
    canImportOrders: canAct && !!connection?.canImportOrders,
    upload,
    remove,
    importOrders,
    checkListings,
  };
}
