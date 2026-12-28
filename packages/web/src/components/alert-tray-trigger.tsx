import { EmptyState } from "@/components/empty-state";
import { TrayNotificationRow } from "@/components/tray-notification-row";
import { Button } from "@/components/ui/button";
import { DynamicPopover } from "@/components/ui/responsive-popover";
import { BulkJobTrayRow } from "@/features/bulk-jobs/components/background-task-rows";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useAlertTrayRefresh } from "@/hooks/alerts/use-alert-tray-refresh";
import { useTrayNotifications } from "@/hooks/alerts/use-tray-notifications";
import { BACKGROUND_TASKS_PATH } from "@/lib/constants/bulk-jobs";
import type { AlertTrayTriggerProps, TrayGroupProps } from "@/lib/interfaces/alerts";
import { cn } from "@/lib/utils";
import { IconBell, IconRefresh } from "@tabler/icons-react";
import { useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";

function TrayGroup({ title, action, children }: TrayGroupProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col">
      <div className="flex min-h-7 items-center justify-between gap-2 pl-2">
        <h3 id={headingId} className="text-xs font-medium text-foreground/70">
          {title}
        </h3>
        {action}
      </div>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}

export function AlertTrayTrigger({
  trigger,
  side = "right",
  align = "start",
}: AlertTrayTriggerProps) {
  const { t } = useTranslation("common");
  const location = useLocation();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [openLocationKey, setOpenLocationKey] = useState<string | null>(null);
  const { needsAction, updates, runningJobs, unseenCount } = useTrayNotifications();
  const showsBackgroundTasksLink = useFeatureFlag("queuedOperations");
  const { refresh, isRefreshing } = useAlertTrayRefresh();
  const [status, setStatus] = useState("");
  const clearableUpdates = updates.filter(({ onDismiss }) => onDismiss);
  const isEmpty = needsAction.length + updates.length + runningJobs.length === 0;

  const refreshTray = async () => {
    setStatus("");
    const succeeded = await refresh();
    setStatus(succeeded ? t("alerts.tray.refreshed") : t("alerts.tray.refreshFailed"));
  };
  const announceDismissed = () => {
    setStatus(t("alerts.tray.dismissed"));
    titleRef.current?.focus();
  };

  return (
    <DynamicPopover
      label={t("alerts.tray.title")}
      open={openLocationKey === location.key}
      onOpenChange={(isOpen) => {
        setStatus("");
        setOpenLocationKey(isOpen ? location.key : null);
      }}
      side={side}
      align={align}
      contentClassName="md:max-h-[min(36rem,var(--available-height))] md:w-96 md:gap-0 md:p-0"
      trigger={trigger(unseenCount)}
    >
      <div className="flex shrink-0 items-center justify-between md:border-b md:py-1.5 md:pr-1.5 md:pl-3.5">
        <h2 ref={titleRef} tabIndex={-1} className="text-base font-semibold outline-none md:text-sm">
          {t("alerts.tray.title")}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("alerts.tray.refresh")}
          title={t("alerts.tray.refresh")}
          disabled={isRefreshing}
          onClick={() => void refreshTray()}
        >
          <IconRefresh
            aria-hidden
            className={cn(isRefreshing && "animate-spin motion-reduce:animate-none")}
          />
        </Button>
      </div>
      <span role="status" className="sr-only">
        {status}
      </span>
      <div className="flex flex-col gap-2 max-md:-mx-2 md:min-h-0 md:overflow-y-auto md:p-1.5">
        {isEmpty && <EmptyState size="compact" icon={IconBell} title={t("alerts.tray.empty")} />}
        {needsAction.length > 0 && (
          <TrayGroup title={t("alerts.tray.needsAction")}>
            {needsAction.map((notification) => (
              <TrayNotificationRow
                key={notification.id}
                notification={notification}
                onDismissed={announceDismissed}
              />
            ))}
          </TrayGroup>
        )}
        {runningJobs.length > 0 && (
          <TrayGroup title={t("alerts.tray.inProgress")}>
            {runningJobs.map((job) => (
              <BulkJobTrayRow key={job.guid} job={job} />
            ))}
          </TrayGroup>
        )}
        {updates.length > 0 && (
          <TrayGroup
            title={t("alerts.tray.updates")}
            action={
              clearableUpdates.length > 1 && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    clearableUpdates.forEach(({ onDismiss }) => onDismiss?.());
                    announceDismissed();
                  }}
                >
                  {t("alerts.tray.clearAll")}
                </Button>
              )
            }
          >
            {updates.map((notification) => (
              <TrayNotificationRow
                key={notification.id}
                notification={notification}
                onDismissed={announceDismissed}
              />
            ))}
          </TrayGroup>
        )}
      </div>
      {showsBackgroundTasksLink && (
        <div className="flex shrink-0 flex-col md:border-t md:p-1.5">
          <Button variant="ghost" nativeButton={false} role="link" render={<Link to={BACKGROUND_TASKS_PATH} />}>
            {t("bulkJobs.page.seeAll")}
          </Button>
        </div>
      )}
    </DynamicPopover>
  );
}
