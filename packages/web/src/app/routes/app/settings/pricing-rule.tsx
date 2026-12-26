import { Callout } from "@/components/callout";
import { EmptyState } from "@/components/empty-state";
import { FormSkeleton } from "@/components/form-skeleton";
import { PageHeader } from "@/components/page-header";
import { SkeletonStatus } from "@/components/skeleton-status";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useOffersPhonePricing } from "@/features/business/api/use-offers-phone-pricing";
import { PricingRuleEditor } from "@/features/business/components/pricing-rule-editor";
import { PricingRuleSummaryCard } from "@/features/business/components/pricing-rule-summary";
import { PRICING_RULE_NEW_ID, PRICING_SELLING_PATH } from "@/lib/constants/business";
import { MOBILE_NAV_SCROLL_PADDING_CLASS } from "@/lib/constants/nav";
import { cn } from "@/lib/utils";
import { FALLBACK_PRICING_RULE_ID, PRICE_SOURCE_FIELDS } from "@magic-vault/shared";
import { IconWand } from "@tabler/icons-react";
import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";

export default function PricingRulePage() {
  const { t } = useTranslation("business");
  const canEditOnThisScreen = useOffersPhonePricing({ onDesktop: true });
  const params = useParams<{ ruleId: string }>();
  const [newRuleId] = useState(() => crypto.randomUUID());
  const { settings, access, isLoading } = useBusinessAccess();
  const isNew = params.ruleId === PRICING_RULE_NEW_ID;
  const ruleId = isNew ? newRuleId : (params.ruleId ?? "");
  const rule =
    ruleId === FALLBACK_PRICING_RULE_ID
      ? (settings?.sell.fallbackRule ?? null)
      : (settings?.sell.rules.find((entry) => entry.id === ruleId) ?? null);
  const currency = access ? PRICE_SOURCE_FIELDS[access.priceSource].currency : "USD";
  const fallbackHeader = (
    <PageHeader
      title={isNew ? t("pricingRules.editor.newTitle") : t("pricingRules.editor.editTitle")}
      backTo={PRICING_SELLING_PATH}
      backLabel={t("pricingRules.editor.back")}
      maxWidthClassName="max-w-5xl"
    />
  );
  const fallbackBody = (body: ReactNode) => (
    <div className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
      {fallbackHeader}
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 md:px-3">{body}</div>
    </div>
  );

  if (isLoading) {
    return fallbackBody(
      <SkeletonStatus>
        <FormSkeleton />
      </SkeletonStatus>,
    );
  }
  if (!access || access.isLocked || !access.canManageSettings) {
    return fallbackBody(<Callout variant="info">{t("settings.managersOnly")}</Callout>);
  }
  if (!isNew && !rule) {
    return fallbackBody(
      <EmptyState
        icon={IconWand}
        title={t("pricingRules.editor.notFound")}
        description={t("pricingRules.editor.notFoundDescription")}
      />,
    );
  }
  if (!canEditOnThisScreen) {
    return fallbackBody(
      <>
        <Callout variant="info">{t("pricingRules.editOnDesktop")}</Callout>
        {rule && <PricingRuleSummaryCard rule={rule} />}
      </>,
    );
  }
  return <PricingRuleEditor key={ruleId} ruleId={ruleId} rule={rule} currency={currency} />;
}
