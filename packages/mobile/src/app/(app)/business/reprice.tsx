import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import {
  FALLBACK_PRICING_RULE_ID,
  MISSING_PRICE_TEXT,
  REPRICE_PREVIEW_MAX_ROWS,
  type RepriceChange,
} from "@magic-vault/shared";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { CheckboxIndicator } from "@/components/ui/checkbox-indicator";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { ListSkeleton } from "@/components/ui/list-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { SectionHeader } from "@/components/ui/section-header";
import { StatGroup } from "@/components/ui/stat-group";
import { StatTile } from "@/components/ui/stat-tile";
import { StatTileSkeleton } from "@/components/ui/stat-tile-skeleton";
import { useToast } from "@/components/ui/toast-provider";
import {
  applyReprice,
  businessSettingsQueryOptions,
  previewReprice,
  revertReprice,
} from "@/features/business/api/business-access";
import { billingQueryOptions } from "@/features/org/api/billing";
import { useActiveOrgId } from "@/hooks/use-org";
import { usePricing } from "@/hooks/use-pricing";
import { useTheme } from "@/hooks/use-theme";
import {
  BUSINESS_QUERY_KEY,
  REPRICE_ALL_INVENTORY_SCOPE,
  REPRICE_QUERY_KEY,
  REPRICE_UNDO_TOAST_DURATION_MS,
} from "@/lib/constants/business";
import { SPACING } from "@/lib/constants/theme";

export default function RepriceScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { format } = usePricing();
  const settings = useQuery(businessSettingsQueryOptions(orgId));
  const billing = useQuery(billingQueryOptions(orgId));
  const isReviewEnabled = billing.data?.featureFlags?.repriceReview === true;
  const [keptScanIds, setKeptScanIds] = useState<ReadonlySet<string>>(new Set());
  const toggleKept = (scanId: string) =>
    setKeptScanIds((current) => {
      const next = new Set(current);
      if (next.has(scanId)) next.delete(scanId);
      else next.add(scanId);
      return next;
    });
  const keepsCards = isReviewEnabled && keptScanIds.size > 0;
  const announce = (message: string, tone: "success" | "destructive") => {
    AccessibilityInfo.announceForAccessibility(message);
    showToast({ message, tone });
  };
  const undo = async (runId: string, count: number) => {
    try {
      const { queuedJob } = await revertReprice(runId);
      if (queuedJob) return;
      await queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      announce(t("business.reprice.undone", { count }), "success");
    } catch {
      announce(t("business.reprice.undoFailed"), "destructive");
    }
  };
  const preview = useQuery({
    queryKey: [...REPRICE_QUERY_KEY, orgId],
    queryFn: () => previewReprice(REPRICE_ALL_INVENTORY_SCOPE),
    enabled: !!orgId,
    staleTime: 0,
    gcTime: 0,
  });
  const apply = useMutation({
    mutationFn: () =>
      applyReprice(
        keepsCards ? { ...REPRICE_ALL_INVENTORY_SCOPE, keepScanIds: [...keptScanIds] } : REPRICE_ALL_INVENTORY_SCOPE,
      ),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: BUSINESS_QUERY_KEY });
      router.back();
      if (result.queuedJob) return;
      const message = t("business.reprice.applied", { count: result.changedCount });
      const runId = result.runId;
      AccessibilityInfo.announceForAccessibility(message);
      showToast({
        message,
        tone: "success",
        ...(runId
          ? {
              durationMs: REPRICE_UNDO_TOAST_DURATION_MS,
              action: { label: t("business.reprice.undo"), onPress: () => void undo(runId, result.changedCount) },
            }
          : {}),
      });
    },
  });
  const rules = settings.data?.settings.sell.rules ?? [];
  const summary = preview.data;
  const applyCount = Math.max((summary?.changedCount ?? 0) - (isReviewEnabled ? keptScanIds.size : 0), 0);

  const ruleName = (ruleId: string | null) =>
    ruleId == null
      ? t("business.reprice.noRule")
      : ruleId === FALLBACK_PRICING_RULE_ID
        ? t("business.pricingRules.everythingElse")
        : (rules.find((rule) => rule.id === ruleId)?.name ?? t("business.reprice.deletedRule"));
  const priceText = (price: number | null) => (price == null ? MISSING_PRICE_TEXT : format(price));
  const changeSubtitle = (change: RepriceChange) =>
    [
      change.setCode?.toUpperCase(),
      change.collectorNumber,
      change.condition,
      change.isFoil ? t("business.reprice.foil") : null,
      ruleName(change.ruleId),
    ]
      .filter(Boolean)
      .join(" · ");

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader title={t("business.reprice.title")} subtitle={t("business.reprice.description")} />
      <PinnedActionsLayout
        actions={
          <Button
            size="lg"
            label={t("business.reprice.apply", { count: applyCount })}
            loading={apply.isPending}
            disabled={!summary || applyCount === 0}
            onPress={() => apply.mutate()}
          />
        }
      >
        {apply.isError ? <Callout tone="destructive" title={t("business.reprice.applyFailed")} error={apply.error} /> : null}
        {preview.isLoading ? (
          <View style={{ gap: SPACING.md }}>
            <StatGroup>
              <StatTileSkeleton hasIcon={false} hasHint={false} />
              <StatTileSkeleton hasIcon={false} hasHint={false} />
            </StatGroup>
            <ListSkeleton />
          </View>
        ) : !summary ? (
          <QueryErrorState
            title={t("business.reprice.loadFailed")}
            error={preview.error}
            onRetry={() => void preview.refetch()}
            isRetrying={preview.isRefetching}
          />
        ) : (
          <View style={{ gap: SPACING.lg }}>
            <StatGroup>
              <StatTile label={t("business.reprice.cardCount")} value={String(summary.cardCount)} />
              <StatTile label={t("business.reprice.changedCount")} value={String(summary.changedCount)} />
            </StatGroup>
            <StatGroup>
              <StatTile label={t("business.reprice.unmatchedCount")} value={String(summary.unmatchedCount)} />
              <StatTile
                label={t("business.reprice.listedValue")}
                value={t("business.reprice.valueChange", {
                  before: format(summary.totalBefore),
                  after: format(summary.totalAfter),
                })}
              />
            </StatGroup>
            {summary.ruleCounts.length > 0 ? (
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("business.reprice.byRule")} />
                <ListGroup>
                  {summary.ruleCounts.map((entry) => (
                    <ListRow
                      key={entry.ruleId}
                      title={ruleName(entry.ruleId)}
                      value={t("business.reprice.cards", { count: entry.count })}
                    />
                  ))}
                </ListGroup>
              </View>
            ) : null}
            {summary.changes.length === 0 ? (
              <AppText tone="secondary" accessibilityLiveRegion="polite">
                {t("business.reprice.noChanges")}
              </AppText>
            ) : (
              <View style={{ gap: SPACING.sm }}>
                <SectionHeader title={t("business.reprice.changesHeading", { count: REPRICE_PREVIEW_MAX_ROWS })} />
                <ListGroup>
                  {summary.changes.map((change) => (
                    <ListRow
                      key={change.scanId}
                      title={change.name}
                      subtitle={changeSubtitle(change)}
                      value={t("business.reprice.valueChange", {
                        before: priceText(change.previousPrice),
                        after: priceText(change.nextPrice),
                      })}
                      leading={isReviewEnabled ? <CheckboxIndicator checked={!keptScanIds.has(change.scanId)} /> : undefined}
                      checked={isReviewEnabled ? !keptScanIds.has(change.scanId) : undefined}
                      accessibilityHint={isReviewEnabled ? t("business.reprice.applyTo", { name: change.name }) : undefined}
                      onPress={isReviewEnabled ? () => toggleKept(change.scanId) : undefined}
                    />
                  ))}
                </ListGroup>
                {isReviewEnabled ? (
                  <AppText size="xs" tone="secondary" accessibilityLiveRegion="polite">
                    {keptScanIds.size > 0
                      ? t("business.reprice.keptHint", { count: keptScanIds.size })
                      : t("business.reprice.untickHint")}
                  </AppText>
                ) : null}
              </View>
            )}
          </View>
        )}
      </PinnedActionsLayout>
    </View>
  );
}
