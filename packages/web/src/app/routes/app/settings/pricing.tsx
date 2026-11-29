import { MarketPricingSections } from "@/components/market-pricing-sections";
import { SaveBar } from "@/components/save-bar";
import { SettingsSections } from "@/components/settings-section";
import { UnsavedChangesGuard } from "@/components/unsaved-changes-guard";
import { useBilling } from "@/features/billing/api/use-billing";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { SkeletonStatus } from "@/components/skeleton-status";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrgSettingsDraft } from "@/features/companies/api/use-org-settings-draft";
import { BUSINESS_PRICING_PATH } from "@/lib/constants/business";
import { Navigate, useLocation } from "react-router-dom";

function MarketPricingSettings() {
  const draft = useOrgSettingsDraft();

  return (
    <SettingsSections>
      <MarketPricingSections draft={draft} />
      <SaveBar
        show={draft.isDirty}
        isSaving={draft.isSaving}
        onSave={draft.save}
        onDiscard={draft.discard}
      />
      <UnsavedChangesGuard isDirty={draft.isDirty} onDiscard={draft.discard} />
    </SettingsSections>
  );
}

export default function SettingsPricingPage() {
  const hasBusinessTools = useHasBusinessTools();
  const { isLoading: isBillingLoading } = useBilling();
  const { search } = useLocation();
  if (isBillingLoading) {
    return (
      <SettingsSections>
        <SkeletonStatus>
          <Skeleton className="h-48 w-full rounded-card" />
        </SkeletonStatus>
      </SettingsSections>
    );
  }
  return hasBusinessTools ? (
    <Navigate to={`${BUSINESS_PRICING_PATH}${search}`} replace />
  ) : (
    <MarketPricingSettings />
  );
}
