import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { CardThumbnail } from "@/components/cards/card-thumbnail";
import { AppText } from "@/components/ui/app-text";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Sheet } from "@/components/ui/sheet";
import { businessSettingsQueryOptions } from "@/features/business/api/business-access";
import { pricingTestCardsQueryOptions } from "@/features/business/api/pricing-rules";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { BusinessListSearch } from "@/features/business/components/business-list-search";
import { PricingTestResult } from "@/features/business/components/pricing-test-result";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useActiveOrgId } from "@/hooks/use-org";
import { BUSINESS_LIST_SEARCH_DEBOUNCE_MS } from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";
import { absoluteUrl } from "@/lib/url";
import type { PricingTestCardRowProps, PricingTestSheetProps } from "@/lib/interfaces/business";

function PricingTestCardRow({ card, onSelect }: PricingTestCardRowProps) {
  const { t } = useTranslation();
  return (
    <ListRow
      leading={<CardThumbnail imageUrl={absoluteUrl(card.imageUrl)} />}
      title={card.cardName}
      subtitle={[
        card.setCode?.toUpperCase(),
        card.collectorNumber ? `#${card.collectorNumber}` : null,
        t(`business.pricingRules.conditions.${card.condition}`),
        card.isFoil ? t("cards.foil") : null,
      ]
        .filter(Boolean)
        .join(" · ")}
      onPress={onSelect}
    />
  );
}

export function PricingTestSheet({ visible, isRuleFinished, test, viewedRuleId, onClose }: PricingTestSheetProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const { canPriceMarketplaces } = useMobilePricing();
  const { data: settings } = useQuery(businessSettingsQueryOptions(orgId));
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), BUSINESS_LIST_SEARCH_DEBOUNCE_MS);
  const isSearching = search.trim() !== "" && debouncedSearch !== "";
  const found = useQuery({
    ...pricingTestCardsQueryOptions(orgId, debouncedSearch, null),
    enabled: !!orgId && isSearching,
  });
  const close = () => {
    setSearch("");
    onClose();
  };

  const content = (() => {
    if (isSearching) {
      if (found.isError) {
        return (
          <QueryErrorState error={found.error} onRetry={() => void found.refetch()} isRetrying={found.isRefetching} />
        );
      }
      if (!found.data) return <ListSkeleton rows={3} leading="thumbnail" hasSubtitle />;
      if (found.data.length === 0) {
        return (
          <AppText tone="secondary" accessibilityLiveRegion="polite">
            {t("business.pricingWorkspace.tester.noResults")}
          </AppText>
        );
      }
      return (
        <ListGroup>
          {found.data.map((card) => (
            <PricingTestCardRow
              key={card.scanId}
              card={card}
              onSelect={() => {
                test.selectCard(card.scanId);
                setSearch("");
              }}
            />
          ))}
        </ListGroup>
      );
    }
    if (test.isError) {
      return (
        <QueryErrorState
          title={t("business.pricingWorkspace.tester.loadFailed")}
          onRetry={test.retry}
          isRetrying={test.isUpdating}
        />
      );
    }
    if (test.hasNoCards) {
      return <AppText tone="secondary">{t("business.pricingWorkspace.tester.noCards")}</AppText>;
    }
    if (!test.pipeline?.example) return <ListSkeleton rows={3} leading="none" />;
    return (
      <PricingTestResult
        pipeline={test.pipeline}
        rules={test.testedRules}
        fallbackRule={test.fallbackRule}
        viewedRuleId={viewedRuleId}
        marketplacePricing={canPriceMarketplaces ? (settings?.settings.sell.marketplaces ?? null) : null}
      />
    );
  })();

  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={t("business.pricingWorkspace.tester.heading")}
      description={t("business.pricingWorkspace.tester.description")}
    >
      <View style={{ gap: SPACING.md }}>
        <BusinessListSearch
          value={search}
          onChange={setSearch}
          placeholder={t("business.pricingWorkspace.tester.search")}
        />
        {isRuleFinished ? null : (
          <Callout tone="warning" title={t("business.pricingWorkspace.status.invalid")} />
        )}
        {content}
      </View>
    </Sheet>
  );
}
