import { formatShortDateTime } from "@/lib/format";
import type { MarketplaceActivityTextProps } from "@/lib/interfaces/marketplaces";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function MarketplaceActivityText({ activity }: MarketplaceActivityTextProps) {
  const { t } = useTranslation("settings");
  const failedLast =
    !!activity?.lastFailedAt && (!activity.lastSucceededAt || activity.lastFailedAt > activity.lastSucceededAt);
  if (failedLast && activity?.lastFailedAt) {
    return (
      <span className="inline-flex items-center gap-1 align-middle text-warning-foreground">
        <IconAlertTriangle aria-hidden className="size-4 shrink-0" />
        {t("marketplaces.lastFailed", { date: formatShortDateTime(activity.lastFailedAt) })}
      </span>
    );
  }
  if (activity?.lastSucceededAt) {
    return <span>{t("marketplaces.lastSucceeded", { date: formatShortDateTime(activity.lastSucceededAt) })}</span>;
  }
  return <span className="text-foreground/70">{t("marketplaces.neverRan")}</span>;
}
