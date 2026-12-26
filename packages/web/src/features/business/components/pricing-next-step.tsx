import { useBusinessStages, useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { BUSINESS_STAGE_ICONS, PRICING_UPDATES_PATH } from "@/lib/constants/business";
import type { PricingNextStepProps } from "@/lib/interfaces/business";
import { useTranslation } from "react-i18next";

export function PricingNextStep({ updateCount }: PricingNextStepProps) {
  const { t } = useTranslation("business");
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const listingsStage = useBusinessStages().find(({ stage }) => stage === "listings");
  const listingsPath = isWorkflowEnabled ? listingsStage?.path : undefined;
  const nextPath = listingsPath ?? (updateCount > 0 ? PRICING_UPDATES_PATH : undefined);
  if (!nextPath) return null;
  return (
    <BusinessNextStep
      icon={BUSINESS_STAGE_ICONS.listings}
      title={t("pricingWorkspace.next.title")}
      description={
        updateCount > 0
          ? t("pricingWorkspace.next.updates", { count: updateCount })
          : t("pricingWorkspace.next.listings")
      }
      to={nextPath}
      actionLabel={t(listingsPath ? "pricingWorkspace.next.openListings" : "pricingWorkspace.next.openUpdates")}
    />
  );
}
