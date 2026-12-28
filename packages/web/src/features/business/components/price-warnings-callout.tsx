import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import type { PriceWarningsCalloutProps } from "@/lib/interfaces/business";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PriceWarningsCallout({ onShowCards }: PriceWarningsCalloutProps) {
  const { t } = useTranslation("business");
  const summary = usePriceWarningSummary();
  if (!summary) return null;
  return (
    <Callout
      variant="warning"
      icon={IconAlertTriangle}
      action={
        <Button variant="outline" onClick={onShowCards}>
          {t("priceWarnings.showCards")}
        </Button>
      }
    >
      {t("priceWarnings.callout", { count: summary.count })}
    </Callout>
  );
}
