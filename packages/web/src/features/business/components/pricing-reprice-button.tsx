import { Button } from "@/components/ui/button";
import { RepriceDialog } from "@/features/business/components/reprice-dialog";
import { REPRICE_ALL_INVENTORY_SCOPE } from "@/lib/constants/business";
import type { PricingRepriceButtonProps } from "@/lib/interfaces/business";
import { IconWand } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function PricingRepriceButton({ isDirty, isLoading = false }: PricingRepriceButtonProps) {
  const { t } = useTranslation("business");
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        data-tour="pricing-rules-reprice"
        disabled={isDirty || isLoading}
        onClick={() => setIsOpen(true)}
      >
        <IconWand />
        {isDirty ? t("pricingWorkspace.saveToReprice") : t("pricingRules.reprice")}
      </Button>
      <RepriceDialog open={isOpen} onOpenChange={setIsOpen} scope={REPRICE_ALL_INVENTORY_SCOPE} />
    </>
  );
}
