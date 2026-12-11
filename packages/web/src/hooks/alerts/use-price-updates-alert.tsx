import { Button } from "@/components/ui/button";
import { usePriceUpdateCardCount } from "@/features/business/api/use-price-update-card-count";
import { PRICING_UPDATES_PATH } from "@/lib/constants/business";
import { ALERT_BANNER_ACTION_CLASS } from "@/lib/constants/colors";
import type { AppAlert } from "@/lib/interfaces/alerts";
import { IconTag } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function usePriceUpdatesAlert(): AppAlert | null {
  const { t } = useTranslation("common");
  const cardCount = usePriceUpdateCardCount();
  if (cardCount === 0) return null;
  return {
    id: `price-updates-${cardCount}`,
    severity: "warning",
    icon: IconTag,
    message: t("priceUpdates.alertMessage", { count: cardCount }),
    actions: (
      <Button
        variant="outline"
        className={ALERT_BANNER_ACTION_CLASS}
        nativeButton={false}
        render={<Link to={PRICING_UPDATES_PATH} />}
      >
        {t("priceUpdates.alertAction")}
      </Button>
    ),
  };
}
