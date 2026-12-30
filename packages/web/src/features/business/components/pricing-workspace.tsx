import { SaveBar } from "@/components/save-bar";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import {
  pricingInventorySummaryQueryOptions,
  pricingTestCardsQueryOptions,
} from "@/features/business/api/business";
import { usePricingPreview } from "@/features/business/api/use-pricing-preview";
import { usePricingReviewWork } from "@/features/business/api/use-pricing-review-work";
import { usePricingWorkspaceViews } from "@/features/business/api/use-pricing-workspace-views";
import { useSellRuleDrafts } from "@/features/business/api/use-sell-rule-drafts";
import { BusinessPageHeader } from "@/features/business/components/business-page-header";
import { BusinessSplitView } from "@/features/business/components/business-split-view";
import { PricingBasePanel } from "@/features/business/components/pricing-base-panel";
import { PricingBuyPanel } from "@/features/business/components/pricing-buy-panel";
import { PricingCardTester } from "@/features/business/components/pricing-card-tester";
import { PricingHeaderActions } from "@/features/business/components/pricing-header-actions";
import { PricingMarketplacesPanel } from "@/features/business/components/pricing-marketplaces-panel";
import { PricingNewRulePanel } from "@/features/business/components/pricing-new-rule-panel";
import { PricingNextStep } from "@/features/business/components/pricing-next-step";
import { ReadyToListNotice } from "@/features/business/components/ready-to-list-notice";
import { PricingRepriceStatus } from "@/features/business/components/pricing-reprice-status";
import { PricingReviewHistory } from "@/features/business/components/pricing-review-history";
import { PricingReviewPanel } from "@/features/business/components/pricing-review-panel";
import { PricingRulePanel } from "@/features/business/components/pricing-rule-panel";
import { PricingSchedulePanel } from "@/features/business/components/pricing-schedule-panel";
import { PricingWorkspaceRail } from "@/features/business/components/pricing-workspace-rail";
import { useFocusInvalidPricingField } from "@/features/business/api/use-focus-invalid-pricing-field";
import {
  pricingLandingView,
  pricingRuleIdOfInvalidField,
  pricingViewOfInvalidField,
  pricingWorkspaceLocation,
  pricingWorkspacePath,
  requestedPricingView,
} from "@/features/business/lib/pricing-workspace";
import { useOrg } from "@/features/companies/api/use-organization";
import {
  PRICING_WORKSPACE_REVIEW_VIEWS,
  PRICING_WORKSPACE_SKELETON_ROWS,
  PRICING_WORKSPACE_TESTER_VIEWS,
} from "@/lib/constants/business";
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
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";

export function PricingWorkspace({ drafts }: PricingDraftsProps) {
  const { t } = useTranslation("business");
  const { orgDraft, businessDraft } = drafts;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { activeOrg } = useOrg();
  const orgId = activeOrg?.id;
  const views = usePricingWorkspaceViews();
  const ruleDrafts = useSellRuleDrafts(businessDraft);
  const priceSource = useWatch({ control: orgDraft.control, name: "priceSource" });
  const marketplacePricing = useWatch({ control: businessDraft.control, name: "sell.marketplaces" });
  const reviewWork = usePricingReviewWork(views);
  const [landingView, setLandingView] = useState<PricingWorkspaceView | null>(null);
  if (!landingView && !!orgId && !reviewWork.isLoading) {
    setLandingView(pricingLandingView(views, reviewWork.counts));
  }
  const isLanding = !requestedPricingView(searchParams);
  const location = pricingWorkspaceLocation(
    searchParams,
    views,
    ruleDrafts.rules,
    landingView ?? undefined,
  );
  const { view, ruleId } = location;
  const isReviewing = PRICING_WORKSPACE_REVIEW_VIEWS.some((key) => key === view);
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
    review: () => <PricingReviewPanel view="review" rules={ruleDrafts.rules} />,
    held: () => <PricingReviewPanel view="held" rules={ruleDrafts.rules} />,
    atLimit: () => <PricingReviewPanel view="atLimit" rules={ruleDrafts.rules} />,
    noPrice: () => <PricingReviewPanel view="noPrice" rules={ruleDrafts.rules} />,
    updates: () => <PricingReviewPanel view="updates" rules={ruleDrafts.rules} />,
    marketplaces: () => <PricingMarketplacesPanel drafts={drafts} />,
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

  const isLoading = orgDraft.isLoading || businessDraft.isLoading || (isLanding && !landingView);
  const showsNextStep =
    !reviewWork.isLoading &&
    reviewWork.waitingCount === 0 &&
    (isLanding || (isReviewing && view !== "updates"));

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <BusinessPageHeader
        view="pricing"
        description={t("pricingPage.description")}
        actions={<PricingHeaderActions canReprice isDirty={isDirty} isLoading={isLoading} />}
      />
      {isLoading ? (
        <BusinessSplitView
          list={
            <SkeletonStatus className="flex flex-col gap-1.5">
              {Array.from({ length: PRICING_WORKSPACE_SKELETON_ROWS }, (_, index) => (
                <Skeleton key={index} className="h-6 w-full rounded-lg" />
              ))}
            </SkeletonStatus>
          }
        >
          <Skeleton className="h-10 w-1/2 shrink-0 rounded-lg" />
          <Skeleton className="h-80 w-full shrink-0 rounded-card" />
        </BusinessSplitView>
      ) : (
        <BusinessSplitView
          list={
            <PricingWorkspaceRail
              location={location}
              views={views}
              reviewCounts={reviewWork.counts}
              ruleDrafts={ruleDrafts}
              cardCountByRuleId={cardCountByRuleId}
            >
              <PricingRepriceStatus preview={preview} isDirty={isDirty} />
            </PricingWorkspaceRail>
          }
        >
          {(isLanding || isReviewing) && <ReadyToListNotice />}
          {showsNextStep && <PricingNextStep updateCount={reviewWork.counts.updates ?? 0} />}
          <div
            ref={containerRef}
            className={cn(
              "grid items-start gap-3",
              showsTester && "xl:grid-cols-[minmax(0,1fr)_18rem]",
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
        </BusinessSplitView>
      )}
      <SaveBar show={isDirty} isSaving={drafts.isSaving} onSave={() => void save()} onDiscard={discard} />
      <UnsavedChangesGuard isDirty={isDirty} onDiscard={discard} allowsSearchParamChanges />
    </div>
  );
}
