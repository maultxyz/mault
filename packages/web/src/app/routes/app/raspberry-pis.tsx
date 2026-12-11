import { EmptyState } from "@/components/empty-state";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { PageHeader } from "@/components/page-header";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRaspberryPiHub } from "@/features/raspberry-pis/api/use-raspberry-pi-hub";
import { RaspberryPiHubCard } from "@/features/raspberry-pis/components/raspberry-pi-hub-card";
import { RaspberryPiRunDialog } from "@/features/raspberry-pis/components/raspberry-pi-run-dialog";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { HOME_PATH, MOBILE_ACCOUNT_PATH, MOBILE_NAV_SCROLL_PADDING_CLASS, MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { cn } from "@/lib/utils";
import type { PiHostSummary } from "@magic-vault/shared";
import { IconCpu } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate } from "react-router-dom";

export default function RaspberryPisPage() {
  const { t } = useTranslation("machines");
  const isMobile = useIsMobile();
  const hub = useRaspberryPiHub();
  const [runHost, setRunHost] = useState<PiHostSummary | null>(null);
  const title = t("hub.title");

  if (!hub.isFlagLoading && !hub.isEnabled) return <Navigate to={HOME_PATH} replace />;

  const body = hub.isFlagLoading || hub.isLoading ? (
    <div className="grid gap-3 md:grid-cols-2 md:gap-2 xl:grid-cols-3">
      <Skeleton className="h-40 rounded-card" />
      <Skeleton className="h-40 rounded-card" />
    </div>
  ) : hub.isError && hub.entries.length === 0 ? (
    <LoadErrorCallout message={t("hub.loadFailed")} onRetry={() => void hub.refetch()} />
  ) : hub.entries.length === 0 ? (
    <EmptyState
      icon={IconCpu}
      title={t("hub.empty.title")}
      description={t("hub.empty.description")}
      action={
        <Button nativeButton={false} render={<Link to={SETTINGS_PATHS["raspberry-pis"]} />}>
          {t("hub.empty.action")}
        </Button>
      }
    />
  ) : (
    <div className="grid gap-3 md:grid-cols-2 md:gap-2 xl:grid-cols-3">
      {hub.entries.map((entry) => (
        <RaspberryPiHubCard key={entry.host.guid} entry={entry} onStartRun={setRunHost} />
      ))}
    </div>
  );

  const runDialog = runHost && (
    <RaspberryPiRunDialog host={runHost} open={!!runHost} onOpenChange={(open) => !open && setRunHost(null)} />
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader title={title} backTo={MOBILE_ACCOUNT_PATH} />
        <div className={cn("min-h-0 flex-1 overflow-y-auto", MOBILE_NAV_SCROLL_PADDING_CLASS)}>
          <div className={MOBILE_PAGE_BODY_CLASS}>{body}</div>
        </div>
        {runDialog}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageHeader title={title} description={t("hub.description")} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-6xl flex-col p-4 md:px-3 md:py-2">{body}</div>
      </div>
      {runDialog}
    </div>
  );
}
