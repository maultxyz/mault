import { SettingsGroup } from "@/components/settings-group";
import { SettingsJumpList } from "@/components/settings-jump-list";
import { SettingsSections } from "@/components/settings-section";
import { PlanPreviewSection } from "@/features/admin/components/plan-preview-section";
import { PricingModeSection } from "@/features/admin/components/pricing-mode-section";
import { PlanSettingsManager } from "@/features/admin/components/plan-settings-manager";
import { SubscriptionSummaryPanel } from "@/features/admin/components/subscription-summary-panel";
import { ADMIN_PLANS_GROUP_IDS } from "@/lib/constants/admin";
import { useTranslation } from "react-i18next";

export default function AdminPlansPage() {
  const { t } = useTranslation("admin");
  const subscriptionsLabel = t("pageGroups.subscriptions");
  const contentsLabel = t("pageGroups.planContents");

  return (
    <SettingsSections>
      <SettingsJumpList
        items={[
          { id: ADMIN_PLANS_GROUP_IDS.subscriptions, label: subscriptionsLabel },
          { id: ADMIN_PLANS_GROUP_IDS.contents, label: contentsLabel },
        ]}
      />
      <SettingsGroup id={ADMIN_PLANS_GROUP_IDS.subscriptions} heading={subscriptionsLabel}>
        <SubscriptionSummaryPanel />
        <PricingModeSection />
        <PlanPreviewSection />
      </SettingsGroup>
      <SettingsGroup id={ADMIN_PLANS_GROUP_IDS.contents} heading={contentsLabel}>
        <PlanSettingsManager />
      </SettingsGroup>
    </SettingsSections>
  );
}
