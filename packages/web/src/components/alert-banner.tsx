import { Button } from "@/components/ui/button";
import type { AppAlert } from "@/lib/interfaces/alerts";
import { ALERT_SEVERITY_BANNER_CLASS } from "@/lib/constants/colors";
import { cn } from "@/lib/utils";
import { IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function AlertBanner({
  alert,
  onDismiss,
  className,
}: {
  alert: AppAlert;
  onDismiss?: () => void;
  className?: string;
}) {
  const { t } = useTranslation("common");
  const Icon = alert.icon;

  return (
    <div
      role={alert.severity === "danger" ? "alert" : "status"}
      className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 border-b px-4 py-1.5 text-xs md:flex md:items-center md:justify-center",
        ALERT_SEVERITY_BANNER_CLASS[alert.severity],
        className,
      )}
    >
      <div className="col-start-1 row-start-1 flex min-w-0 items-start gap-2 md:items-center">
        <Icon aria-hidden className="mt-0.5 size-3.5 shrink-0 md:mt-0" />
        <span className="sr-only">{t(`a11y.severity.${alert.severity}`)} </span>
        {alert.link ? (
          <a
            href={alert.link}
            target="_blank"
            rel="noreferrer"
            className="min-w-0 wrap-anywhere underline underline-offset-2 hover:opacity-80"
          >
            {alert.message}
          </a>
        ) : (
          <span className="min-w-0 wrap-anywhere">{alert.message}</span>
        )}
      </div>
      {alert.actions && (
        <div className="col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-2">
          {alert.actions}
        </div>
      )}
      {onDismiss && (
        <Button
          variant="ghost"
          size="icon"
          onClick={onDismiss}
          aria-label={t("alerts.dismiss")}
          className="col-start-2 row-start-1 shrink-0 text-current hover:bg-black/10 dark:hover:bg-white/10"
        >
          <IconX />
        </Button>
      )}
    </div>
  );
}
