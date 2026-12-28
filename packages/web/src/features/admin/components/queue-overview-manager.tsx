import { DividedRowsSkeleton } from "@/components/divided-rows-skeleton";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { SettingsSection } from "@/components/settings-section";
import { Button } from "@/components/ui/button";
import { queueOverviewQueryOptions } from "@/features/admin/api/queue-overview";
import { PriceSyncQueueTable } from "@/features/admin/components/price-sync-queue-table";
import { QueuedBulkJobsTable } from "@/features/admin/components/queued-bulk-jobs-table";
import { cn } from "@/lib/utils";
import { IconRefresh } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

export function QueueOverviewManager() {
  const { t } = useTranslation("admin");
  const { data, isPending, isError, isFetching, refetch } = useQuery(queueOverviewQueryOptions);
  return (
    <>
      {isError && <LoadErrorCallout message={t("queues.loadFailed")} onRetry={() => void refetch()} />}
      <SettingsSection
        heading={t("queues.tasks.heading")}
        description={t("queues.tasks.description")}
        action={
          <Button variant="outline" disabled={isFetching} onClick={() => void refetch()}>
            <IconRefresh className={cn(isFetching && "animate-spin motion-reduce:animate-none")} />
            {t("queues.refresh")}
          </Button>
        }
      >
        {isPending && <DividedRowsSkeleton leading="none" trailing={["badge"]} />}
        {data && <QueuedBulkJobsTable jobs={data.bulkJobs} totalCount={data.bulkJobCount} />}
      </SettingsSection>
      <SettingsSection heading={t("queues.priceSync.heading")} description={t("queues.priceSync.description")}>
        {isPending && <DividedRowsSkeleton leading="none" trailing={["badge"]} />}
        {data && <PriceSyncQueueTable queue={data.priceSync} />}
      </SettingsSection>
    </>
  );
}
