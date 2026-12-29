import { ViewTabs } from "@/components/view-tabs";
import { usePendingTradeOffers } from "@/features/trade-offers/api/trade-offers";
import { useLookingForPageEnabled } from "@/features/looking-for-list/api/use-looking-for-page-enabled";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { COLLECTIONS_PATH } from "@/lib/constants/collections";
import { LOOKING_FOR_PATH } from "@/lib/constants/looking-for-list";
import { LIBRARY_PATH } from "@/lib/constants/nav";
import { SET_COMPLETION_FLAG, SET_COMPLETION_PATH } from "@/lib/constants/set-completion";
import { STORAGE_PATH } from "@/lib/constants/storage";
import { TRADES_PATH } from "@/lib/constants/trade-offers";
import type { LibraryView, LibraryViewTabsProps } from "@/lib/interfaces/library";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

export function LibraryViewTabs({ value }: LibraryViewTabsProps) {
  const { t } = useTranslation("home");
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const pendingTradeOffers = usePendingTradeOffers();
  const isLookingForPageEnabled = useLookingForPageEnabled();
  const isSetCompletionEnabled = useFeatureFlag(SET_COMPLETION_FLAG);
  const pathByView: Record<LibraryView, string> = {
    collections: isMobile ? LIBRARY_PATH : COLLECTIONS_PATH,
    sets: SET_COMPLETION_PATH,
    storage: STORAGE_PATH,
    trades: TRADES_PATH,
    lookingFor: LOOKING_FOR_PATH,
  };
  return (
    <ViewTabs
      label={t("library.title")}
      className="border-b-0"
      items={[
        { key: "collections" as const, label: t("library.collections") },
        ...(isSetCompletionEnabled ? [{ key: "sets" as const, label: t("library.sets") }] : []),
        { key: "storage" as const, label: t("library.storage") },
        { key: "trades" as const, label: t("library.trades"), badge: pendingTradeOffers.length },
        ...(isLookingForPageEnabled
          ? [{ key: "lookingFor" as const, label: t("library.lookingFor") }]
          : []),
      ]}
      value={value}
      onChange={(next) => navigate(pathByView[next])}
    />
  );
}
