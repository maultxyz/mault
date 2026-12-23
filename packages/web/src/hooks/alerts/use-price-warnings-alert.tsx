import { Button } from "@/components/ui/button";
import { usePriceWarningSummary } from "@/features/business/api/use-price-warnings";
import { BUSINESS_PRICING_PATH, PRICE_WARNINGS_PATH } from "@/lib/constants/business";
import { ALERT_BANNER_ACTION_CLASS } from "@/lib/constants/colors";
import type { AppAlert } from "@/lib/interfaces/alerts";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

export function usePriceWarningsAlert(): AppAlert | null {
  const { t } = useTranslation("common");
  const summary = usePriceWarningSummary();
  const { pathname } = useLocation();
  if (!summary || pathname === BUSINESS_PRICING_PATH) return null;
  return {
    id: `price-warnings-${summary.latestWarnedAt}`,
    severity: "warning",
    icon: IconAlertTriangle,
    message: t("alerts.priceWarnings.message", { count: summary.count }),
    actions: (
      <Button
        variant="outline"
        className={ALERT_BANNER_ACTION_CLASS}
        nativeButton={false}
        render={<Link to={PRICE_WARNINGS_PATH} />}
      >
        {t("alerts.priceWarnings.view")}
      </Button>
    ),
  };
}
