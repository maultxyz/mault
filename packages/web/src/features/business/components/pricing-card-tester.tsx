import { CardImage } from "@/components/card-image";
import { CardImagePreview } from "@/components/card-image-preview";
import { DeferredSearchInput } from "@/components/deferred-search-input";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { pricingTestCardsQueryOptions } from "@/features/business/api/business";
import { PricingTestResult } from "@/features/business/components/pricing-test-result";
import { useOrg } from "@/features/companies/api/use-organization";
import type { PricingCardTesterProps, PricingTestCardOptionProps } from "@/lib/interfaces/business";
import { BUSINESS_LIST_SEARCH_MAX_LENGTH, FALLBACK_PRICING_RULE_ID } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

function TestCardOption({ card, onSelect }: PricingTestCardOptionProps) {
  const { t } = useTranslation("business");
  const { t: tCards } = useTranslation("cards");
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-foreground/6 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <CardImagePreview image={{ small: card.imageUrl }} name={card.cardName} side="left">
          <span className="block aspect-[5/7] w-6 overflow-hidden rounded-sm">
            <CardImage src={card.imageUrl ?? undefined} alt="" />
          </span>
        </CardImagePreview>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{card.cardName}</span>
          <span className="truncate text-xs text-foreground/70">
            {[
              card.setCode?.toUpperCase(),
              card.collectorNumber && `#${card.collectorNumber}`,
              t(`pricingRules.conditions.${card.condition}`),
              card.isFoil && tCards("cardContextMenu.foil"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </span>
      </button>
    </li>
  );
}

export function PricingCardTester({
  preview: state,
  rules,
  fallbackRule,
  viewedRuleId,
  marketplacePricing,
  cardCount,
  selectedScanId,
  isLoadingCards,
  onSelectCard,
}: PricingCardTesterProps) {
  const { t } = useTranslation("business");
  const headingId = useId();
  const { activeOrg } = useOrg();
  const [search, setSearch] = useState("");
  const trimmedSearch = search.trim();
  const found = useQuery({
    ...pricingTestCardsQueryOptions(activeOrg?.id, trimmedSearch, null),
    enabled: !!activeOrg && trimmedSearch.length > 0,
  });
  const { preview, inventory } = state;
  const example = preview?.example ?? null;
  const rule =
    example?.ruleId === FALLBACK_PRICING_RULE_ID
      ? fallbackRule
      : (rules.find((entry) => entry.id === example?.ruleId) ?? null);
  const draftCount = inventory?.ruleCounts.find((entry) => entry.ruleId === viewedRuleId);
  const shownCount = inventory ? (draftCount?.count ?? 0) : cardCount;

  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-3 rounded-card border bg-card p-4"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id={headingId} className="font-heading text-base font-semibold">
          {t("pricingWorkspace.tester.heading")}
        </h2>
        <p className="text-xs text-pretty text-foreground/70">
          {t("pricingWorkspace.tester.description")}
        </p>
      </div>
      <DeferredSearchInput
        value={search}
        onValueChange={setSearch}
        placeholder={t("pricingWorkspace.tester.search")}
        maxLength={BUSINESS_LIST_SEARCH_MAX_LENGTH}
        isLoading={trimmedSearch.length > 0 && found.isFetching}
        className="flex-none"
      />
      {trimmedSearch ? (
        found.isError ? (
          <LoadErrorCallout message={t("errors.loadFailed")} onRetry={() => void found.refetch()} />
        ) : found.data?.length === 0 ? (
          <p role="status" className="py-2 text-sm text-foreground/70">
            {t("pricingWorkspace.tester.noResults")}
          </p>
        ) : (
          <ul aria-label={t("pricingWorkspace.tester.results")} className="flex flex-col gap-0.5">
            {found.data?.map((card) => (
              <TestCardOption
                key={card.scanId}
                card={card}
                onSelect={() => {
                  onSelectCard(card.scanId);
                  setSearch("");
                }}
              />
            ))}
          </ul>
        )
      ) : example && preview ? (
        <PricingTestResult
          example={example}
          currency={preview.currency}
          currentCurrency={preview.currentCurrency}
          rule={rule}
          viewedRuleId={viewedRuleId}
          marketplacePricing={marketplacePricing}
        />
      ) : state.isError ? (
        <LoadErrorCallout message={t("pricingWorkspace.tester.loadFailed")} onRetry={state.retry} />
      ) : !isLoadingCards && !selectedScanId ? (
        <p className="py-2 text-sm text-pretty text-foreground/70">
          {t("pricingWorkspace.tester.noCards")}
        </p>
      ) : (
        <SkeletonStatus className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="aspect-[5/7] w-12 rounded-sm" />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
          <Skeleton className="h-32 w-full rounded-lg" />
        </SkeletonStatus>
      )}
      {viewedRuleId && shownCount != null && (
        <p role="status" className="border-t pt-3 text-xs text-foreground/70">
          {[
            t("pricingWorkspace.tester.ruleCards", { count: shownCount }),
            draftCount && draftCount.changedCount > 0
              ? t("pricingWorkspace.tester.ruleChanges", { count: draftCount.changedCount })
              : null,
          ]
            .filter(Boolean)
            .join(" ")}
        </p>
      )}
    </section>
  );
}
