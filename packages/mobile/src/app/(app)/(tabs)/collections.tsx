import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { TabStrip } from "@/components/ui/tab-strip";
import { CollectionsLibraryView } from "@/features/collections/components/collections-library-view";
import { LibrarySplitView } from "@/features/collections/components/library-split-view";
import { useLookingForPageEnabled } from "@/features/looking-for/api/use-looking-for-page-enabled";
import { LookingForLibraryView } from "@/features/looking-for/components/looking-for-library-view";
import { useSetCompletionEnabled } from "@/features/set-completion/api/set-completion";
import { SetCompletionLibraryView } from "@/features/set-completion/components/set-completion-library-view";
import { StorageLibraryView } from "@/features/storage/components/storage-library-view";
import { pendingTradeOffersQueryOptions } from "@/features/trade-offers/api/trade-offers";
import { TradesLibraryView } from "@/features/trade-offers/components/trades-library-view";
import { useLayoutClass } from "@/hooks/use-layout-class";
import { useActiveOrgId } from "@/hooks/use-org";
import { LIBRARY_VIEWS } from "@/lib/constants/library";
import type { LibraryView } from "@/lib/interfaces/library";

export default function LibraryScreen() {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const { showsSplitView } = useLayoutClass();
  const { data: pendingTradeOffers = [] } = useQuery(pendingTradeOffersQueryOptions(orgId));
  const { view: viewParam } = useLocalSearchParams<{ view?: string }>();
  const isLookingForPageEnabled = useLookingForPageEnabled();
  const requestedView: LibraryView = LIBRARY_VIEWS.find((candidate) => candidate === viewParam) ?? "collections";
  const isSetCompletionEnabled = useSetCompletionEnabled();
  const isViewHidden =
    (requestedView === "lookingFor" && !isLookingForPageEnabled) || (requestedView === "sets" && !isSetCompletionEnabled);
  const view = isViewHidden ? "collections" : requestedView;
  const viewSwitcher = (
    <TabStrip
      inline
      items={[
        { value: "collections" as const, label: t("tabs.collections") },
        ...(isSetCompletionEnabled ? [{ value: "sets" as const, label: t("tabs.sets") }] : []),
        { value: "storage" as const, label: t("tabs.storage") },
        { value: "trades" as const, label: t("tabs.trades"), badge: pendingTradeOffers.length },
        ...(isLookingForPageEnabled ? [{ value: "lookingFor" as const, label: t("tabs.lookingFor") }] : []),
      ]}
      value={view}
      onChange={(next) => router.setParams({ view: next })}
    />
  );
  const title = t("tabs.library");
  if (showsSplitView && (view === "collections" || view === "storage")) {
    return <LibrarySplitView view={view} title={title} viewSwitcher={viewSwitcher} />;
  }
  if (view === "sets") return <SetCompletionLibraryView title={title} viewSwitcher={viewSwitcher} />;
  if (view === "storage") return <StorageLibraryView title={title} viewSwitcher={viewSwitcher} />;
  if (view === "trades") return <TradesLibraryView title={title} viewSwitcher={viewSwitcher} />;
  if (view === "lookingFor") return <LookingForLibraryView title={title} viewSwitcher={viewSwitcher} />;
  return <CollectionsLibraryView title={title} viewSwitcher={viewSwitcher} />;
}
