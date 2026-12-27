import { Button } from "@/components/ui/button";
import { ALERT_SEVERITY_ICON_CLASS } from "@/lib/constants/colors";
import { TRAY_ROW_LINK_CLASS } from "@/lib/constants/ui";
import { formatDateTime } from "@/lib/format";
import type { TrayNotificationRowProps } from "@/lib/interfaces/alerts";
import { cn } from "@/lib/utils";
import { IconX } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function TrayNotificationRow({ notification, onDismissed }: TrayNotificationRowProps) {
  const { t } = useTranslation("common");
  const { severity, icon: Icon, message, path, externalLink, onDismiss } = notification;
  const details = [
    notification.detail?.replace(/\.$/, ""),
    notification.occurredAt && formatDateTime(notification.occurredAt),
  ].filter(Boolean);
  return (
    <li
      className={cn(
        "relative flex items-start gap-2.5 rounded-md p-2",
        (path || externalLink) && "transition-colors hover:bg-foreground/6",
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "mt-0.5 size-4 shrink-0",
          notification.iconClass ?? ALERT_SEVERITY_ICON_CLASS[severity],
        )}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm text-foreground wrap-break-word">
          <span className="sr-only">{t(`a11y.severity.${severity}`)} </span>
          {path ? (
            <Link to={path} onClick={notification.onOpen} className={TRAY_ROW_LINK_CLASS}>
              {message}
            </Link>
          ) : externalLink ? (
            <a href={externalLink} target="_blank" rel="noreferrer" className={TRAY_ROW_LINK_CLASS}>
              {message}
            </a>
          ) : (
            message
          )}
        </span>
        {details.length > 0 && (
          <span className="text-xs text-foreground/70 tabular-nums">{details.join(" · ")}</span>
        )}
        {notification.actions && (
          <div className="relative z-1 flex flex-wrap gap-1.5 self-start pt-1 empty:hidden">
            {notification.actions}
          </div>
        )}
      </div>
      {onDismiss && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={notification.dismissLabel}
          className="relative z-1 -my-0.5"
          onClick={() => {
            onDismiss();
            onDismissed();
          }}
        >
          <IconX aria-hidden />
        </Button>
      )}
    </li>
  );
}
