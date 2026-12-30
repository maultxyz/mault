import { useQuery } from "@tanstack/react-query";
import { collectionsWithUnmarkedCards } from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { businessOverviewQueryOptions } from "@/features/business/api/business";
import { businessAccessQueryOptions } from "@/features/business/api/business-access";
import { useMarkReadyToList } from "@/features/business/api/use-mark-ready-to-list";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { CardsToListSheet } from "@/features/business/components/cards-to-list-sheet";
import { openUnmarkedCards } from "@/features/business/lib/open-unmarked-cards";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";

export function ReadyToListNotice() {
  const { t, i18n } = useTranslation();
  const orgId = useActiveOrgId();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  const access = useQuery(businessAccessQueryOptions(orgId));
  const canManageListings = !!access.data && !access.data.isLocked && access.data.canManageListings;
  const { data: overview } = useQuery({
    ...businessOverviewQueryOptions(orgId),
    enabled: !!orgId && canListOnMarketplaces && canManageListings,
  });
  const { canMarkAll, isMarking, markAll } = useMarkReadyToList();
  const [isChoosingCollection, setIsChoosingCollection] = useState(false);
  const notReadyCardCount = overview?.listingReadiness?.notReadyCardCount ?? 0;
  const collections = collectionsWithUnmarkedCards(overview?.listingReadiness?.collections ?? []);
  const [firstCollection] = collections;
  if (notReadyCardCount === 0 || !firstCollection) return null;
  return (
    <>
      <Callout
        tone="info"
        title={t("business.pricingReadyToList.title", {
          count: notReadyCardCount,
          formattedCount: notReadyCardCount.toLocaleString(i18n.language),
        })}
        description={t(canMarkAll ? "business.readyToList.description" : "business.pricingReadyToList.description")}
        action={
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
            {canMarkAll ? (
              <Button
                size="sm"
                label={t("business.readyToList.markAll")}
                loading={isMarking}
                onPress={() => markAll({})}
              />
            ) : null}
            <Button
              size="sm"
              variant="secondary"
              label={t("business.pricingReadyToList.action")}
              onPress={() =>
                collections.length === 1 ? openUnmarkedCards(firstCollection.guid) : setIsChoosingCollection(true)
              }
            />
          </View>
        }
      />
      <CardsToListSheet
        collections={collections}
        visible={isChoosingCollection}
        onClose={() => setIsChoosingCollection(false)}
        onOpenCollection={openUnmarkedCards}
      />
    </>
  );
}
