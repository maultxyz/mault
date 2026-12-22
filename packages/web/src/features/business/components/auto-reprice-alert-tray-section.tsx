import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/features/business/lib/format";
import { PRICING_CHANGES_PATH } from "@/lib/constants/business";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import type { AutoRepriceAlertTraySectionProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { IconTag } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function AutoRepriceAlertTraySection({ autoRepriceAlert, onNavigate }: AutoRepriceAlertTraySectionProps) {
  const { t } = useTranslation("common");
  const headingId = useId();
  const { alert, isMarkingSeen, markSeen } = autoRepriceAlert;
  if (!alert) return null;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-0.5">
      <h3
        id={headingId}
        className="px-1 pt-1 text-xs font-medium tracking-wide text-foreground/70 uppercase"
      >
        {t("alerts.autoReprice.trayHeading")}
      </h3>
      <div className="flex items-start gap-2 rounded-md p-2 hover:bg-foreground/6">
        <IconTag className={cn("mt-0.5 size-3.5 shrink-0", ALERT_SEVERITY_ICON_CLASS.info)} aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-foreground">
            {t("alerts.autoReprice.message", { count: alert.changedCount })}
          </span>
          <span className="text-xs text-foreground/70">{formatDateTime(alert.repricedAt)}</span>
          <div className="flex flex-wrap gap-1.5">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to={PRICING_CHANGES_PATH} />}
              onClick={onNavigate}
            >
              {t("alerts.autoReprice.view")}
            </Button>
            <Button
              variant="ghost"
              disabled={isMarkingSeen}
              aria-label={t("alerts.autoReprice.dismissLabel")}
              onClick={() => markSeen(alert)}
            >
              {t("alerts.dismiss")}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
