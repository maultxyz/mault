import {
  BUSINESS_PRICING_PATH,
  BUSINESS_PRICING_TAB_PARAM,
  PRICE_WARNINGS_PARAM,
  PRICE_WARNINGS_PARAM_VALUE,
  PRICING_WORKSPACE_RULE_PARAM,
  PRICING_WORKSPACE_VIEW_BY_TAB,
  PRICING_WORKSPACE_VIEW_PARAM,
} from "@/lib/constants/business";
import type {
  PricingWorkspaceLocation,
  PricingWorkspaceView,
  SellPriceDirection,
} from "@/lib/interfaces/business";
import {
  FALLBACK_PRICING_RULE_ID,
  type PricingPipelineExample,
  type PricingRule,
} from "@magic-vault/shared";

function requestedView(params: URLSearchParams): string | undefined {
  const view = params.get(PRICING_WORKSPACE_VIEW_PARAM);
  if (view) return view;
  if (params.get(PRICE_WARNINGS_PARAM) === PRICE_WARNINGS_PARAM_VALUE) return "review";
  return PRICING_WORKSPACE_VIEW_BY_TAB[params.get(BUSINESS_PRICING_TAB_PARAM) ?? ""];
}

export function pricingWorkspaceLocation(
  params: URLSearchParams,
  views: readonly PricingWorkspaceView[],
  rules: readonly Pick<PricingRule, "id">[],
): PricingWorkspaceLocation {
  const requested = requestedView(params);
  const view =
    views.find((key) => key === requested) ??
    (requested === "history" ? views.find((key) => key === "review") : undefined) ??
    views.find((key) => key === "review") ??
    "rule";
  if (view !== "rule") return { view, ruleId: null };
  const requestedRuleId = params.get(PRICING_WORKSPACE_RULE_PARAM);
  const ruleId =
    requestedRuleId === FALLBACK_PRICING_RULE_ID || rules.some((rule) => rule.id === requestedRuleId)
      ? requestedRuleId
      : (rules[0]?.id ?? FALLBACK_PRICING_RULE_ID);
  return { view, ruleId };
}

export function pricingWorkspacePath(view: PricingWorkspaceView, ruleId?: string): string {
  const params = new URLSearchParams({ [PRICING_WORKSPACE_VIEW_PARAM]: view });
  if (ruleId) params.set(PRICING_WORKSPACE_RULE_PARAM, ruleId);
  return `${BUSINESS_PRICING_PATH}?${params}`;
}

export function sellPriceDirection(
  example: Pick<PricingPipelineExample, "sellPrice" | "currentSellPrice">,
  changesCurrency = false,
): SellPriceDirection {
  const { sellPrice, currentSellPrice } = example;
  if (sellPrice == null || currentSellPrice == null) {
    return sellPrice === currentSellPrice ? "same" : "new";
  }
  if (changesCurrency) return "new";
  const centsDelta = Math.round(sellPrice * 100) - Math.round(currentSellPrice * 100);
  if (centsDelta === 0) return "same";
  return centsDelta > 0 ? "up" : "down";
}

export function buyShareOfMarketPercent(
  example: Pick<PricingPipelineExample, "buyPrice" | "marketPrice">,
): number | null {
  const { buyPrice, marketPrice } = example;
  if (buyPrice <= 0 || marketPrice == null || marketPrice <= 0) return null;
  return Math.round((buyPrice / marketPrice) * 100);
}

export function movedRule(rules: readonly PricingRule[], ruleId: string, offset: -1 | 1): PricingRule[] {
  const from = rules.findIndex((rule) => rule.id === ruleId);
  const to = from + offset;
  const next = [...rules];
  if (from < 0 || to < 0 || to >= rules.length) return next;
  const [rule] = next.splice(from, 1);
  next.splice(to, 0, rule);
  return next;
}
