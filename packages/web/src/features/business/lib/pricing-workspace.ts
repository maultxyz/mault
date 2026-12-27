import {
  BUSINESS_PRICING_PATH,
  BUSINESS_PRICING_TAB_PARAM,
  PRICE_WARNINGS_PARAM,
  PRICE_WARNINGS_PARAM_VALUE,
  PRICING_WORKSPACE_DECISION_VIEWS,
  PRICING_WORKSPACE_RULE_PARAM,
  PRICING_WORKSPACE_VIEW_BY_TAB,
  PRICING_WORKSPACE_VIEW_PARAM,
} from "@/lib/constants/business";
import type {
  InvalidPricingField,
  PricingReviewCounts,
  PricingWorkspaceLocation,
  PricingWorkspaceView,
} from "@/lib/interfaces/business";
import {
  FALLBACK_PRICING_RULE_ID,
  type PricingRule,
} from "@magic-vault/shared";

export function requestedPricingView(params: URLSearchParams): string | undefined {
  const view = params.get(PRICING_WORKSPACE_VIEW_PARAM);
  if (view) return view;
  if (params.get(PRICE_WARNINGS_PARAM) === PRICE_WARNINGS_PARAM_VALUE) return "review";
  return PRICING_WORKSPACE_VIEW_BY_TAB[params.get(BUSINESS_PRICING_TAB_PARAM) ?? ""];
}

export function pricingWorkspaceLocation(
  params: URLSearchParams,
  views: readonly PricingWorkspaceView[],
  rules: readonly Pick<PricingRule, "id">[],
  landingView: PricingWorkspaceView = "review",
): PricingWorkspaceLocation {
  const requested = requestedPricingView(params);
  const view =
    views.find((key) => key === requested) ??
    (requested === "history" ? views.find((key) => key === "review") : undefined) ??
    views.find((key) => key === landingView) ??
    "rule";
  if (view !== "rule") return { view, ruleId: null };
  const requestedRuleId = params.get(PRICING_WORKSPACE_RULE_PARAM);
  const ruleId =
    requestedRuleId === FALLBACK_PRICING_RULE_ID || rules.some((rule) => rule.id === requestedRuleId)
      ? requestedRuleId
      : (rules[0]?.id ?? FALLBACK_PRICING_RULE_ID);
  return { view, ruleId };
}

export function pricingLandingView(
  views: readonly PricingWorkspaceView[],
  counts: PricingReviewCounts,
): PricingWorkspaceView {
  return (
    PRICING_WORKSPACE_DECISION_VIEWS.find((view) => views.includes(view) && (counts[view] ?? 0) > 0) ??
    "rule"
  );
}

export function pricingViewOfInvalidField({ draft, path }: InvalidPricingField): PricingWorkspaceView {
  if (draft === "org") return "base";
  if (path.startsWith("buylist")) return "buy";
  if (path.startsWith("sell.marketplaces")) return "marketplaces";
  if (path.startsWith("sell.rules") || path.startsWith("sell.fallbackRule")) return "rule";
  return "schedule";
}

export function pricingRuleIdOfInvalidField(
  { path }: InvalidPricingField,
  rules: readonly Pick<PricingRule, "id">[],
): string | undefined {
  if (path.startsWith("sell.fallbackRule")) return FALLBACK_PRICING_RULE_ID;
  const index = /^sell\.rules\.(\d+)/.exec(path)?.[1];
  return index === undefined ? undefined : rules[Number(index)]?.id;
}

export function pricingWorkspacePath(view: PricingWorkspaceView, ruleId?: string): string {
  const params = new URLSearchParams({ [PRICING_WORKSPACE_VIEW_PARAM]: view });
  if (ruleId) params.set(PRICING_WORKSPACE_RULE_PARAM, ruleId);
  return `${BUSINESS_PRICING_PATH}?${params}`;
}
