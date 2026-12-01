import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useResolveContentReport } from "@/features/admin/api/content-reports";
import { formatDateTime } from "@/lib/format";
import type { ContentReportRowProps } from "@/lib/interfaces/guest-moderation";
import { IconCheck } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ContentReportRow({ report }: ContentReportRowProps) {
  const { t } = useTranslation("admin");
  const resolve = useResolveContentReport();

  return (
    <li className="flex flex-wrap items-start gap-3 px-3 py-2.5 text-sm">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium break-words">{report.guestName}</span>
          <Badge variant="destructive">{t(`contentReports.reasons.${report.reason}`)}</Badge>
          <Badge variant="outline">{t(`contentReports.sources.${report.source}`)}</Badge>
        </div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-xs">
          <dt className="text-foreground/70">{t("contentReports.organization")}</dt>
          <dd className="break-words">{report.orgName ?? report.orgId}</dd>
          <dt className="text-foreground/70">{t("contentReports.contact")}</dt>
          <dd className="break-words select-all">{report.guestContact || "-"}</dd>
          {report.guestNote && (
            <>
              <dt className="text-foreground/70">{t("contentReports.note")}</dt>
              <dd className="break-words whitespace-pre-line">{report.guestNote}</dd>
            </>
          )}
          {report.details && (
            <>
              <dt className="text-foreground/70">{t("contentReports.details")}</dt>
              <dd className="break-words whitespace-pre-line">{report.details}</dd>
            </>
          )}
          <dt className="text-foreground/70">{t("contentReports.reportedOn")}</dt>
          <dd>{formatDateTime(report.createdAt)}</dd>
          {report.resolvedAt && (
            <>
              <dt className="text-foreground/70">{t("contentReports.resolvedOn")}</dt>
              <dd>{formatDateTime(report.resolvedAt)}</dd>
            </>
          )}
        </dl>
      </div>
      {report.status === "open" && (
        <Button
          variant="outline"
          disabled={resolve.isPending && resolve.variables === report.guid}
          aria-label={t("contentReports.resolveFor", { name: report.guestName })}
          onClick={() => resolve.mutate(report.guid)}
        >
          <IconCheck />
          {t("contentReports.resolve")}
        </Button>
      )}
    </li>
  );
}
