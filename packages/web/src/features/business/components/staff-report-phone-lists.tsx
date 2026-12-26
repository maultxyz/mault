import { formatDateTime, formatPercent } from "@/features/business/lib/format";
import { appLocale } from "@/lib/format";
import type { ActivityPhoneListProps, StaffPhoneListProps } from "@/lib/interfaces/business";
import { ACTIVITY_ACTION_KEYS } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function StaffPhoneList({ rows }: StaffPhoneListProps) {
  const { t } = useTranslation("business");
  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
      {rows.map((row) => (
        <li key={row.userId} className="flex flex-col gap-2 p-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="min-w-0 truncate text-sm font-medium">{row.userName}</h3>
            <p className="text-xs text-foreground/70">
              {t("reports.staff.lastScan", { date: formatDateTime(row.lastScanAt) })}
            </p>
          </div>
          <dl className="grid grid-cols-4 gap-2">
            {[
              { label: t("table.scans"), value: row.scans.toLocaleString(appLocale()) },
              { label: t("table.matchRate"), value: formatPercent(row.scans ? row.matched / row.scans : null) },
              { label: t("table.corrected"), value: row.corrected.toLocaleString(appLocale()) },
              { label: t("table.actions"), value: row.actions.toLocaleString(appLocale()) },
            ].map(({ label, value }) => (
              <div key={label} className="flex min-w-0 flex-col-reverse justify-end">
                <dt className="text-xs text-foreground/70">{label}</dt>
                <dd className="text-sm font-medium tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function ActivityPhoneList({ entries }: ActivityPhoneListProps) {
  const { t } = useTranslation("business");
  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-card border bg-card">
      {entries.map((entry) => (
        <li key={entry.guid} className="flex flex-col gap-0.5 p-3">
          <p className="text-sm">
            {t(`activity.messages.${ACTIVITY_ACTION_KEYS[entry.action]}`, {
              ...entry.details,
              summary: entry.summary ?? "",
            })}
          </p>
          <p className="text-xs text-foreground/70">
            {[entry.userName, formatDateTime(entry.createdAt)].filter(Boolean).join(" · ")}
          </p>
        </li>
      ))}
    </ul>
  );
}
