import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMobileScanToolsEnabled } from "@/features/scanner/api/use-mobile-scan-tools-enabled";
import { setStorageSelection } from "@/features/storage/lib/storage-selection-store";
import { STORAGE_LABELS_ROUTE } from "@/lib/constants/storage";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { STORAGE_LABELS_PATH, STORAGE_LOCATION_SEARCH_PARAM } from "@magic-vault/shared";
import { Alert, Linking } from "react-native";
import { useActiveShareLinkCount } from "@/features/share-links/api/use-active-share-link-count";
import { deleteStorageLocation } from "@/features/storage/api/storage";
import { useStoragePlanUses } from "@/features/storage/api/use-storage-plan-uses";
import type { StorageLocationActionsOptions, StorageLocationActionTarget } from "@/lib/interfaces/storage";
import type { OptionItem } from "@/lib/interfaces/ui";
import { WEB_URL } from "@/lib/constants/config";

export function useStorageLocationActions({ onDeleted, shareLinkCountGuid }: StorageLocationActionsOptions = {}) {
  const { t } = useTranslation();
  const activeShareLinkCount = useActiveShareLinkCount(shareLinkCountGuid);
  const queryClient = useQueryClient();
  const hasScanTools = useMobileScanToolsEnabled();
  const { presetNamesUsing } = useStoragePlanUses();
  const remove = useMutation({
    mutationFn: (guid: string) => deleteStorageLocation(guid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["storage-locations"] });
      onDeleted?.();
    },
  });

  const options: OptionItem[] = [
    {
      value: "share",
      label: activeShareLinkCount > 0 ? t("storage.shareWithCount", { count: activeShareLinkCount }) : t("storage.share"),
    },
    { value: "addCard", label: t("collections.addCard") },
    ...(hasScanTools ? [{ value: "quickAdd", label: t("quickAdd.button") }] : []),
    { value: "printLabel", label: t("storage.printLabel") },
    { value: "rename", label: t("storage.edit") },
    { value: "delete", label: t("storage.delete") },
  ];

  const runAction = (location: StorageLocationActionTarget, action: string) => {
    if (action === "share") {
      router.push({ pathname: "/share-link", params: { kind: "storage", guid: location.guid } });
    } else if (action === "addCard") {
      router.push({ pathname: "/add-card", params: { addToLocation: location.guid } });
    } else if (action === "quickAdd") {
      router.push({ pathname: "/quick-add", params: { locationGuid: location.guid } });
    } else if (action === "printLabel" && hasScanTools) {
      setStorageSelection([location.guid]);
      router.push(STORAGE_LABELS_ROUTE);
    } else if (action === "printLabel") {
      void Linking.openURL(
        `${WEB_URL}${STORAGE_LABELS_PATH}?${STORAGE_LOCATION_SEARCH_PARAM}=${encodeURIComponent(location.guid)}`,
      );
    } else if (action === "rename") {
      router.push({ pathname: "/storage-name", params: { guid: location.guid, name: location.name } });
    } else if (action === "delete") {
      const presetNames = presetNamesUsing([location.guid]);
      const description = [
        t("storage.deleteDescription"),
        ...(presetNames.length > 0 ? [t("storage.deleteInPlans", { presets: presetNames.join(", ") })] : []),
      ].join("\n\n");
      Alert.alert(t("storage.deleteTitle", { name: location.name }), description, [
        { text: t("storage.cancel"), style: "cancel" },
        { text: t("storage.delete"), style: "destructive", onPress: () => remove.mutate(location.guid) },
      ]);
    }
  };

  return { options, runAction, remove };
}
