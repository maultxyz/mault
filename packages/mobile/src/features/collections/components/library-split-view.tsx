import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { EmptyState } from "@/components/ui/empty-state";
import { SplitView } from "@/components/ui/split-view";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { CollectionDetail } from "@/features/collections/components/collection-detail";
import { CollectionsLibraryView } from "@/features/collections/components/collections-library-view";
import { StorageLibraryView } from "@/features/storage/components/storage-library-view";
import { StorageLocationDetail } from "@/features/storage/components/storage-location-detail";
import { readLastOpenedCollectionGuid } from "@/hooks/use-collection-view-memory";
import { useLayoutClass } from "@/hooks/use-layout-class";
import { useActiveOrgId } from "@/hooks/use-org";
import { useTheme } from "@/hooks/use-theme";
import { SPLIT_VIEW_LIST_WIDTH } from "@/lib/constants/layout";
import type { LibrarySplitViewProps } from "@/lib/interfaces/library";

export function LibrarySplitView({ view, title, viewSwitcher }: LibrarySplitViewProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const orgId = useActiveOrgId();
  const { width } = useLayoutClass();
  const detailWidth = width - SPLIT_VIEW_LIST_WIDTH;
  const { data: collections } = useQuery(collectionsQueryOptions(orgId));
  const [chosenCollectionGuid, setChosenCollectionGuid] = useState<string | null>(() => readLastOpenedCollectionGuid(orgId));
  const [storageLocationGuid, setStorageLocationGuid] = useState<string | null>(null);
  const collectionGuid = collections?.some((collection) => collection.guid === chosenCollectionGuid)
    ? chosenCollectionGuid
    : (collections?.[0]?.guid ?? null);
  const selectedGuid = view === "storage" ? storageLocationGuid : collectionGuid;

  const list =
    view === "storage" ? (
      <StorageLibraryView
        title={title}
        viewSwitcher={viewSwitcher}
        selectedGuid={storageLocationGuid}
        onSelectGuid={setStorageLocationGuid}
      />
    ) : (
      <CollectionsLibraryView
        title={title}
        viewSwitcher={viewSwitcher}
        selectedGuid={collectionGuid}
        onSelectGuid={setChosenCollectionGuid}
      />
    );

  const detail = !selectedGuid ? (
    <View style={{ flex: 1, justifyContent: "center", backgroundColor: colors.background }}>
      <EmptyState
        icon={view === "storage" ? "storage" : "collections"}
        title={t("library.splitView.nothingSelectedTitle")}
        description={t(view === "storage" ? "library.splitView.chooseStorageLocation" : "library.splitView.chooseCollection")}
      />
    </View>
  ) : view === "storage" ? (
    <StorageLocationDetail
      key={selectedGuid}
      guid={selectedGuid}
      availableWidth={detailWidth}
      onDeleted={() => setStorageLocationGuid(null)}
    />
  ) : (
    <CollectionDetail
      key={selectedGuid}
      guid={selectedGuid}
      availableWidth={detailWidth}
      onDeleted={() => setChosenCollectionGuid(null)}
    />
  );

  return <SplitView list={list} detail={detail} />;
}
