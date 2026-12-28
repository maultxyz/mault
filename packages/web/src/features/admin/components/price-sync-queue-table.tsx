import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PRICE_SYNC_QUEUE_BADGE_VARIANTS } from "@/lib/constants/queue-overview";
import { formatDateTime } from "@/lib/format";
import type { PriceSyncQueueTableProps } from "@/lib/interfaces/queue-overview";
import { PRICE_SYNC_QUEUE_STATUSES } from "@magic-vault/shared";
import { IconStack2 } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function PriceSyncQueueTable({ queue }: PriceSyncQueueTableProps) {
  const { t, i18n } = useTranslation("admin");
  const { counts, entries } = queue;
  const totalCount = PRICE_SYNC_QUEUE_STATUSES.reduce((total, status) => total + counts[status], 0);
  if (entries.length === 0) {
    return <EmptyState size="compact" icon={IconStack2} title={t("queues.priceSync.empty")} />;
  }
  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-wrap gap-1.5">
        {PRICE_SYNC_QUEUE_STATUSES.map((status) => (
          <li key={status}>
            <Badge variant={counts[status] > 0 ? PRICE_SYNC_QUEUE_BADGE_VARIANTS[status] : "secondary"}>
              {t(`queues.priceSync.status.${status}`)}: {counts[status].toLocaleString(i18n.language)}
            </Badge>
          </li>
        ))}
      </ul>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("queues.columns.status")}</TableHead>
            <TableHead>{t("queues.columns.organization")}</TableHead>
            <TableHead className="text-right">{t("queues.columns.repriced")}</TableHead>
            <TableHead className="text-right">{t("queues.columns.attempts")}</TableHead>
            <TableHead>{t("queues.columns.pricesFrom")}</TableHead>
            <TableHead>{t("queues.columns.endedAt")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.orgId}>
              <TableCell>
                <Badge variant={PRICE_SYNC_QUEUE_BADGE_VARIANTS[entry.status]}>
                  {t(`queues.priceSync.status.${entry.status}`)}
                </Badge>
              </TableCell>
              <TableCell>{entry.orgName ?? entry.orgId}</TableCell>
              <TableCell className="text-right tabular-nums">
                {entry.repricedCardCount.toLocaleString(i18n.language)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{entry.attempts}</TableCell>
              <TableCell>{formatDateTime(entry.pricesSyncedAt)}</TableCell>
              <TableCell>{entry.endedAt && formatDateTime(entry.endedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {totalCount > entries.length && (
        <p className="text-xs text-foreground/70">
          {t("queues.showingFirst", { shown: entries.length, total: totalCount })}
        </p>
      )}
    </div>
  );
}
