import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui/empty-state";
import { Screen } from "@/components/ui/screen";
import { BusinessDetailSkeleton } from "@/features/business/components/business-detail-skeleton";
import { IntakeLotDetail } from "@/features/business/components/intake-lot-detail";
import { OrderDetail } from "@/features/business/components/order-detail";
import { BUSINESS_SPLIT_EMPTY_ICONS } from "@/lib/constants/business";
import type { BusinessSplitDetailProps } from "@/lib/interfaces/business";
import { OfflineBannerHostContext } from "@/lib/offline-banner-host-context";

export function BusinessSplitDetail({ kind, guid, onClosed }: BusinessSplitDetailProps) {
  const { t } = useTranslation();
  const content =
    guid === undefined ? (
      <Screen>
        <BusinessDetailSkeleton pillCount={kind === "intake" ? 2 : 0} statTileCount={kind === "intake" ? 2 : 3} />
      </Screen>
    ) : guid === null ? (
      <Screen>
        <EmptyState
          icon={BUSINESS_SPLIT_EMPTY_ICONS[kind]}
          title={t(`business.splitView.${kind}.emptyTitle`)}
          description={t("business.splitView.emptyDescription")}
        />
      </Screen>
    ) : kind === "intake" ? (
      <IntakeLotDetail key={guid} guid={guid} onClosed={onClosed} />
    ) : (
      <OrderDetail key={guid} guid={guid} onClosed={onClosed} />
    );
  return <OfflineBannerHostContext.Provider value>{content}</OfflineBannerHostContext.Provider>;
}
