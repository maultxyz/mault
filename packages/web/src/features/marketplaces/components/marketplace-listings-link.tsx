import { useBusinessWorkflowEnabled } from "@/features/business/api/use-business-stages";
import { useMarketplaceListingsEnabled } from "@/features/business/api/use-marketplace-listings-enabled";
import { BusinessNextStep } from "@/features/business/components/business-next-step";
import { LISTINGS_PATH } from "@/lib/constants/business";
import { IconBuildingStore } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MarketplaceListingsLink() {
  const { t } = useTranslation("business");
  const isWorkflowEnabled = useBusinessWorkflowEnabled();
  const canListOnMarketplaces = useMarketplaceListingsEnabled();
  if (!isWorkflowEnabled || !canListOnMarketplaces) return null;
  return (
    <BusinessNextStep
      icon={IconBuildingStore}
      title={t("listings.fromSettings.title")}
      description={t("listings.fromSettings.description")}
      to={LISTINGS_PATH}
      actionLabel={t("listings.fromSettings.action")}
    />
  );
}
