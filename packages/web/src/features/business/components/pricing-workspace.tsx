import { SaveBar } from "@/components/save-bar";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import {
  pricingInventorySummaryQueryOptions,
  pricingTestCardsQueryOptions,
} from "@/features/business/api/business";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { usePricingPreview } from "@/features/business/api/use-pricing-preview";
import { usePricingWorkspaceViews } from "@/features/business/api/use-pricing-workspace-views";
import { useSellRuleDrafts } from "@/features/business/api/use-sell-rule-drafts";
import { PricingBasePanel } from "@/features/business/components/pricing-base-panel";
import { PricingBuyPanel } from "@/features/business/components/pricing-buy-panel";
import { PricingCardTester } from "@/features/business/components/pricing-card-tester";
import { PricingMarketplacesPanel } from "@/features/business/components/pricing-marketplaces-panel";
import { PricingNewRulePanel } from "@/features/business/components/pricing-new-rule-panel";
import { PricingRepriceStatus } from "@/features/business/components/pricing-reprice-status";
import { PricingReviewAttention } from "@/features/business/components/pricing-review-attention";
import { PricingReviewHistory } from "@/features/business/components/pricing-review-history";
import { PricingReviewUpdates } from "@/features/business/components/pricing-review-updates";
import { PricingReviewWarnings } from "@/features/business/components/pricing-review-warnings";
import { PricingRulePanel } from "@/features/business/components/pricing-rule-panel";
import { PricingSchedulePanel } from "@/features/business/components/pricing-schedule-panel";
import { PricingWorkspaceRail } from "@/features/business/components/pricing-workspace-rail";
import { useFocusInvalidPricingField } from "@/features/business/api/use-focus-invalid-pricing-field";
import {
  pricingRuleIdOfInvalidField,
  pricingViewOfInvalidField,
  pricingWorkspaceLocation,
  pricingWorkspacePath,
} from "@/features/business/lib/pricing-workspace";
import { useOrg } from "@/features/companies/api/use-organization";
import { PRICING_WORKSPACE_TESTER_VIEWS } from "@/lib/constants/business";
import type {
  PricingDraftsProps,
  PricingTesterCard,
  PricingWorkspaceView,
} from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { PRICE_SOURCE_FIELDS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useWatch } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";

export function PricingWorkspace({ drafts }: PricingDraftsProps) {
  const { orgDraft, businessDraft } = drafts;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const views = usePricingWorkspaceViews();
  const ruleDrafts = useSellRuleDrafts(businessDraft);
  const priceSource = useWatch({ control: orgDraft.control, name: "priceSource" });
  const marketplacePricing = useWatch({ control: businessDraft.control, name: "sell.marketplaces" });
  const location = pricingWorkspaceLocation(searchParams, views, ruleDrafts.rules);
  const { view, ruleId } = location;
  const warnings = usePriceWarningSummary();
  const updateCount = usePriceUpdateCardCount();
  const [pickedCard, setPickedCard] = useState<PricingTesterCard | null>(null);
  const [failedRuleId, setFailedRuleId] = useState<string | null>(null);
  const showsTester = PRICING_WORKSPACE_TESTER_VIEWS.includes(view);
  const { data: summary } = useQuery(pricingInventorySummaryQueryOptions(orgId));
  const suggestedCards = useQuery({
    ...pricingTestCardsQueryOptions(orgId, "", ruleId),
    enabled: !!orgId && showsTester,
  });
  const selectedScanId =
    pickedCard && pickedCard.ruleId === ruleId
      ? pickedCard.scanId
      : (suggestedCards.data?.[0]?.scanId ?? null);
  const preview = usePricingPreview({ drafts, scanId: showsTester ? selectedScanId : null });
  const cardCountByRuleId = new Map(
    (preview.inventory?.ruleCounts ?? summary?.ruleCounts ?? []).map((entry) => [entry.ruleId, entry.count]),
  );
  const rule =
    ruleDrafts.rules.find((entry) => entry.id === ruleId) ?? ruleDrafts.fallbackRule;
  const [unfinishedRuleId] = ruleDrafts.unfinishedValuesByRuleId.keys();
  const isDirty = drafts.isDirty || unfinishedRuleId != null;

  const { containerRef, setInvalidField } = useFocusInvalidPricingField(
    (field) => pricingViewOfInvalidField(field) === view,
  );

  const save = async () => {
    if (unfinishedRuleId) {
      setFailedRuleId(unfinishedRuleId);
      navigate(pricingWorkspacePath("rule", unfinishedRuleId));
      return;
    }
    setFailedRuleId(null);
    const invalidField = await drafts.save();
    if (!invalidField) return;
    const invalidView = pricingViewOfInvalidField(invalidField);
    const invalidRuleId = pricingRuleIdOfInvalidField(invalidField, ruleDrafts.rules);
    setInvalidField(invalidField);
    if (invalidRuleId) setFailedRuleId(invalidRuleId);
    if (invalidView !== view || (invalidRuleId && invalidRuleId !== ruleId)) {
      navigate(pricingWorkspacePath(invalidView, invalidRuleId));
    }
  };
  const discard = () => {
    setInvalidField(null);
    setFailedRuleId(null);
    drafts.discard();
    ruleDrafts.resetEdits();
  };

  const panels: Record<PricingWorkspaceView, () => ReactNode> = {
    review: () => <PricingReviewWarnings />,
    held: () => <PricingReviewAttention key="held" view="held" rules={ruleDrafts.rules} />,
    atLimit: () => <PricingReviewAttention key="atLimit" view="atLimit" rules={ruleDrafts.rules} />,
    noPrice: () => <PricingReviewAttention key="noPrice" view="noPrice" rules={ruleDrafts.rules} />,
    marketplaces: () => <PricingMarketplacesPanel drafts={drafts} />,
    updates: () => <PricingReviewUpdates />,
    history: () => <PricingReviewHistory />,
    base: () => <PricingBasePanel drafts={drafts} />,
    rule: () => (
      <PricingRulePanel
        key={`${rule.id}:${ruleDrafts.editVersion}`}
        rule={rule}
        ruleDrafts={ruleDrafts}
        currency={PRICE_SOURCE_FIELDS[priceSource].currency}
        showsAllErrors={failedRuleId === rule.id}
        onRemoved={() => navigate(pricingWorkspacePath("rule"), { replace: true })}
      />
    ),
    newRule: () => (
      <PricingNewRulePanel
        ruleDrafts={ruleDrafts}
        onAdded={(addedRuleId) =>
          navigate(pricingWorkspacePath("rule", addedRuleId), { replace: true })
        }
      />
    ),
    buy: () => <PricingBuyPanel drafts={drafts} />,
    schedule: () => <PricingSchedulePanel drafts={drafts} />,
  };

  if (orgDraft.isLoading || businessDraft.isLoading) {
    return (
      <SkeletonStatus className="flex min-h-0 flex-1">
        <div className="flex w-52 shrink-0 flex-col gap-2 border-r bg-sidebar/70 p-3 lg:w-60">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-6 w-full rounded-lg" />
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 p-3">
          <Skeleton className="h-14 w-full rounded-card" />
          <Skeleton className="h-80 w-full rounded-card" />
        </div>
      </SkeletonStatus>
    );
  }

  return (
    <div className="flex min-h-0 flex-1">
      <PricingWorkspaceRail
        location={location}
        views={views}
        reviewCounts={{ review: warnings?.count ?? 0, updates: updateCount, ...summary?.attention }}
        ruleDrafts={ruleDrafts}
        cardCountByRuleId={cardCountByRuleId}
      >
        <PricingRepriceStatus preview={preview} isDirty={isDirty} />
      </PricingWorkspaceRail>
      <div ref={containerRef} className="min-h-0 min-w-0 flex-1 overflow-y-auto p-3">
        <div
          className={cn(
            "grid items-start gap-3",
            showsTester && "xl:grid-cols-[minmax(0,1fr)_20rem]",
          )}
        >
          {panels[view]()}
          {showsTester && (
            <div className="min-w-0 xl:sticky xl:top-0">
              <PricingCardTester
                preview={preview}
                rules={ruleDrafts.rules}
                fallbackRule={ruleDrafts.fallbackRule}
                viewedRuleId={ruleId}
                marketplacePricing={views.includes("marketplaces") ? marketplacePricing : null}
                cardCount={ruleId && summary ? (cardCountByRuleId.get(ruleId) ?? 0) : null}
                selectedScanId={selectedScanId}
                isLoadingCards={suggestedCards.isLoading}
                onSelectCard={(scanId) => setPickedCard({ ruleId, scanId })}
              />
            </div>
          )}
        </div>
      </div>
      <SaveBar show={isDirty} isSaving={drafts.isSaving} onSave={() => void save()} onDiscard={discard} />
      <UnsavedChangesGuard isDirty={isDirty} onDiscard={discard} allowsSearchParamChanges />
    </div>
  );
}
