import { Button } from "@/components/ui/button";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import { PRICING_UPDATES_PATH } from "@/lib/constants/business";
import type { PriceUpdatesTraySectionProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { IconTag } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function PriceUpdatesTraySection({ cardCount, onNavigate }: PriceUpdatesTraySectionProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  if (cardCount === 0) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-0.5">
      <h3
        id={headingId}
        className="px-1 pt-1 text-xs font-medium tracking-wide text-foreground/70 uppercase"
      >
        {t("priceUpdates.trayHeading")}
      </h3>
      <div className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
        <IconTag className={cn("mt-0.5 size-3.5 shrink-0", ALERT_SEVERITY_ICON_CLASS.warning)} aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-foreground">{t("priceUpdates.trayMessage", { count: cardCount })}</span>
          <div className="flex flex-wrap gap-1">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to={PRICING_UPDATES_PATH} />}
              onClick={onNavigate}
            >
              {t("priceUpdates.trayReview")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
