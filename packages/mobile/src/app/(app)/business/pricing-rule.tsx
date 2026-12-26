import { FALLBACK_PRICING_RULE_ID, PRICE_SOURCE_FIELDS } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Callout } from "@/components/ui/callout";
import { EmptyState } from "@/components/ui/empty-state";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { PageHeader } from "@/components/ui/page-header";
import { QueryErrorState } from "@/components/ui/query-error-state";
import { Screen } from "@/components/ui/screen";
import { businessSettingsQueryOptions } from "@/features/business/api/business-access";
import { useMobilePricing } from "@/features/business/api/use-mobile-pricing";
import { PricingRuleEditor } from "@/features/business/components/pricing-rule-editor";
import { useActiveOrgId } from "@/hooks/use-org";
import { PRICING_RULE_NEW_ID } from "@/lib/constants/business";

export default function PricingRuleScreen() {
  const { t } = useTranslation();
  const { ruleId: openedRuleId } = useLocalSearchParams<{ ruleId: string }>();
  const [newRuleId] = useState(() => Crypto.randomUUID());
  const settings = useQuery(businessSettingsQueryOptions(useActiveOrgId()));
  const { isEnabled } = useMobilePricing();
  const isNew = openedRuleId === PRICING_RULE_NEW_ID;
  const ruleId = isNew ? newRuleId : openedRuleId;
  const sell = settings.data?.settings.sell;
  const [openedRule, setOpenedRule] = useState<{ isKnown: boolean }>({ isKnown: false });
  const rule =
    ruleId === FALLBACK_PRICING_RULE_ID
      ? (sell?.fallbackRule ?? null)
      : isNew
        ? null
        : (sell?.rules.find((entry) => entry.id === ruleId) ?? null);
  const canEdit = isEnabled && !!settings.data;
  if (canEdit && rule && !openedRule.isKnown) setOpenedRule({ isKnown: true });

  if (canEdit && (isNew || rule || openedRule.isKnown)) {
    return (
      <PricingRuleEditor
        key={ruleId}
        ruleId={ruleId}
        rule={rule}
        currency={PRICE_SOURCE_FIELDS[settings.data.access.priceSource].currency}
      />
    );
  }
  return (
    <Screen
      header={
        <PageHeader
          title={isNew ? t("business.pricingRules.editor.newTitle") : t("business.pricingRules.editor.editTitle")}
          onBack={() => router.back()}
        />
      }
    >
      {settings.isPending ? (
        <FormSkeleton fields={4} />
      ) : settings.isError && !settings.data ? (
        <QueryErrorState
          error={settings.error}
          onRetry={() => void settings.refetch()}
          isRetrying={settings.isRefetching}
        />
      ) : !isEnabled ? (
        <Callout tone="info" title={t("settings.pricing.businessManagersOnly")} />
      ) : (
        <EmptyState
          icon="rules"
          title={t("business.pricingRules.editor.notFound")}
          description={t("business.pricingRules.editor.notFoundDescription")}
        />
      )}
    </Screen>
  );
}
