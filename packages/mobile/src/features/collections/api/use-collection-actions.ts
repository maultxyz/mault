import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import {
  collectionsQueryOptions,
  deleteCollection,
  emptyCollection,
  releaseScanLock,
} from "@/features/collections/api/collections";
import { useScanTarget } from "@/features/collections/api/use-scan-target";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useMobileCatchUpEnabled } from "@/features/org/api/use-mobile-catch-up-enabled";
import { useActiveShareLinkCount } from "@/features/share-links/api/use-active-share-link-count";
import { useSetCompletionEnabled } from "@/features/set-completion/api/set-completion";
import { useScanLocks } from "@/features/stream/api/use-app-stream";
import { useToast } from "@/components/ui/toast-provider";
import { useSession } from "@/lib/auth/session";
import { errorMessageWithReason } from "@/lib/error-reason";
import { useActiveOrgId } from "@/hooks/use-org";
import type { CollectionActionsOptions, CollectionActionTarget } from "@/lib/interfaces/collections";
import type { OptionItem } from "@/lib/interfaces/ui";

export function useCollectionActions({
  includesScanInto = false,
  onDeleted,
  shareLinkCountGuid,
  sessionCollectionGuid,
}: CollectionActionsOptions = {}) {
  const { t } = useTranslation();
  const activeShareLinkCount = useActiveShareLinkCount(shareLinkCountGuid);
  const queryClient = useQueryClient();
  const orgId = useActiveOrgId();
  const collectionsOptions = collectionsQueryOptions(orgId);
  const canGiveUpSession = useQuery(billingQueryOptions(orgId)).data?.featureFlags?.mobileGiveUpSession === true;
  const isCatchUpEnabled = useMobileCatchUpEnabled();
  const hasScanTools = useMobileScanToolsEnabled();
  const isSetCompletionEnabled = useSetCompletionEnabled();
  const locks = useScanLocks();
  const { user } = useSession();
  const { showToast } = useToast();
  const ownsSession =
    canGiveUpSession && !!sessionCollectionGuid && !!user && locks[sessionCollectionGuid]?.userId === user.id;
  const { setScanTargetGuid } = useScanTarget();
  const empty = useMutation({
    mutationFn: (guid: string) => emptyCollection(guid),
    onSuccess: (_result, guid) => {
      void queryClient.invalidateQueries({ queryKey: ["collection-cards", guid] });
      void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
      void queryClient.invalidateQueries({ queryKey: collectionsOptions.queryKey });
    },
  });
  const remove = useMutation({
    mutationFn: (guid: string) => deleteCollection(guid),
    onSuccess: (next) => {
      queryClient.setQueryData(collectionsOptions.queryKey, next);
      void queryClient.invalidateQueries({ queryKey: ["org-overview"] });
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
      onDeleted?.();
    },
  });

  const giveUpSession = useMutation({
    mutationFn: (guid: string) => releaseScanLock(guid),
    onSuccess: () => showToast({ message: t("collections.sessionReleased"), tone: "success" }),
    onError: (error) =>
      showToast({ message: errorMessageWithReason(t("collections.releaseFailed"), error, t), tone: "destructive" }),
  });

  const options: OptionItem[] = [
    ...(includesScanInto ? [{ value: "scanInto", label: t("collections.scanInto") }] : []),
    ...(ownsSession ? [{ value: "giveUpSession", label: t("collections.giveUpSession") }] : []),
    {
      value: "share",
      label: activeShareLinkCount > 0
        ? t("collections.shareLinkWithCount", { count: activeShareLinkCount })
        : t("collections.shareLink"),
    },
    { value: "addCard", label: t("collections.addCard") },
    ...(hasScanTools ? [{ value: "quickAdd", label: t("quickAdd.button") }] : []),
    ...(isSetCompletionEnabled ? [{ value: "setCompletion", label: t("setCompletion.title") }] : []),
    { value: "edit", label: t("collections.edit") },
    { value: "importCsv", label: t("collections.importCsv.button") },
    { value: "empty", label: t("collections.empty") },
    { value: "delete", label: t("collections.delete") },
  ];

  const runAction = (collection: CollectionActionTarget, action: string) => {
    if (action === "scanInto") {
      setScanTargetGuid(collection.guid);
      router.navigate("/scan");
    } else if (action === "giveUpSession") {
      giveUpSession.mutate(collection.guid);
    } else if (action === "addCard") {
      router.push({ pathname: "/add-card", params: { addToCollection: collection.guid } });
    } else if (action === "quickAdd") {
      router.push({ pathname: "/quick-add", params: { collectionGuid: collection.guid } });
    } else if (action === "setCompletion") {
      router.navigate({ pathname: "/collections", params: { view: "sets", collection: collection.guid } });
    } else if (action === "edit") {
      router.push({ pathname: "/collection-edit", params: { guid: collection.guid } });
    } else if (action === "importCsv") {
      router.push({ pathname: "/collection-csv-import", params: { guid: collection.guid } });
    } else if (action === "share") {
      router.push({ pathname: "/share-link", params: { kind: "collection", guid: collection.guid } });
    } else if (action === "empty" && isCatchUpEnabled) {
      router.push({ pathname: "/collection-empty", params: { guids: collection.guid } });
    } else if (action === "empty") {
      Alert.alert(t("collections.empty"), t("collections.emptyDescription", { name: collection.name }), [
        { text: t("collections.cancel"), style: "cancel" },
        { text: t("collections.emptyConfirm"), style: "destructive", onPress: () => empty.mutate(collection.guid) },
      ]);
    } else if (action === "delete") {
      Alert.alert(t("collections.delete"), t("collections.deleteDescription", { name: collection.name }), [
        { text: t("collections.cancel"), style: "cancel" },
        { text: t("collections.deleteConfirm"), style: "destructive", onPress: () => remove.mutate(collection.guid) },
      ]);
    }
  };

  return { options, runAction, empty, remove };
}
