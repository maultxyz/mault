import { CompactCount, CompactPrice } from "@/components/compact-value";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBulkJobs } from "@/features/bulk-jobs/api/use-bulk-jobs";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { gameCoverageQueryOptions } from "@/features/games/api/games";
import { useHealthQuery } from "@/features/health/api/health";
import { BACKGROUND_TASKS_PATH } from "@/lib/constants/bulk-jobs";
import { GAMES_ADMIN_PATH } from "@/lib/constants/games";
import { useQuery } from "@tanstack/react-query";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { useCollectionCardsSummary } from "@/features/collections/api/use-collection-cards";
import { useCommLog, useSerial } from "@/features/scanner/api/use-serial";
import { piScanHoldsPort } from "@/features/scanner/api/pi-scan-session";
import { useStation } from "@/features/scanner/api/use-stations";
import { piScanStatusText } from "@/features/scanner/lib/pi-scan-status";
import { useHostStationSession } from "@/features/scanner/api/use-host-station-session";
import { CommLogEntries } from "@/features/scanner/components/comm-log-entries";
import { formatCommLog } from "@/features/scanner/lib/comm-log";
import { useRole } from "@/hooks/use-role";
import { useStickToBottom } from "@/hooks/use-stick-to-bottom";
import { useSyncState } from "@/lib/app-stream";
import { useLatestFirmwareVersion } from "@/hooks/use-latest-firmware-version";
import {
  bulkJobLabel,
  bulkJobPercent,
  bulkJobStatus,
  isFirmwareVersionOutdated,
} from "@magic-vault/shared";
import { IconCopy } from "@tabler/icons-react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useStationToast } from "@/features/scanner/api/use-station-toast";
import type {
  StatusDotProps,
  StatusItemProps,
} from "@/lib/interfaces/status-footer";

export function FooterDivider() {
  return <span aria-hidden className="h-3 w-px bg-border shrink-0" />;
}

function StatusDot({ variant }: StatusDotProps) {
  const colors = {
    success: "bg-success",
    warning: "bg-warning animate-pulse",
    error: "bg-destructive",
    muted: "bg-muted-foreground/30",
  };
  return (
    <span
      aria-hidden
      className={`size-1.5 rounded-full shrink-0 ${colors[variant]}`}
    />
  );
}

function StatusItem({
  label,
  dot,
  tooltip,
  onClick,
}: StatusItemProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        onClick={onClick}
        className={`flex items-center gap-1.5 transition-colors ${
          onClick ? "cursor-pointer hover:text-foreground" : "cursor-default"
        }`}
      >
        <StatusDot variant={dot} />
        <span className="text-xs text-foreground/70">{label}</span>
        <span className="sr-only">{tooltip}</span>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

function SyncStatusItem() {
  const { t, i18n } = useTranslation("common");
  const syncState = useSyncState();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isStaff } = useRole();

  const { status, total, processed, skipped, errors, vectorizeOn } = syncState;
  const done =
    vectorizeOn === "browser" ? processed + errors : processed + skipped;
  const progressTotal =
    vectorizeOn === "browser" ? Math.max(0, total - skipped) : total;

  const visible =
    status !== "idle" &&
    status !== "cancelled" &&
    pathname !== GAMES_ADMIN_PATH;
  if (!visible) return null;

  const dot =
    status === "running"
      ? "warning"
      : status === "completed"
        ? "success"
        : status === "failed"
          ? "error"
          : "muted";

  const countLabel =
    status === "running" && progressTotal > 0
      ? t("statusFooter.syncProgress", {
          done: done.toLocaleString(i18n.language),
          total: progressTotal.toLocaleString(i18n.language),
        })
      : t("statusFooter.syncStatus", { status });

  const tooltip =
    status === "running"
      ? t("statusFooter.syncing")
      : status === "completed"
        ? t("statusFooter.syncCompleted")
        : status === "failed"
          ? t("statusFooter.syncFailed")
          : t("statusFooter.sync");

  return (
    <Tooltip>
      <TooltipTrigger
        onClick={isStaff ? () => navigate(GAMES_ADMIN_PATH) : undefined}
        className={`flex items-center gap-1.5 transition-colors min-w-0 ${
          isStaff ? "cursor-pointer hover:text-foreground" : "cursor-default"
        }`}
      >
        <StatusDot variant={dot} />
        <span className="text-xs text-foreground/70 tabular-nums shrink-0">
          {countLabel}
        </span>
        <span className="sr-only">{tooltip}</span>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export function BulkJobStatusItem() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const canOpenBackgroundTasks = useFeatureFlag("queuedOperations");
  const unfinishedJobs = useBulkJobs().filter((job) => !job.hasFailed);
  const job = unfinishedJobs.find((candidate) => bulkJobStatus(candidate) === "running") ?? unfinishedJobs[0];
  if (pathname === BACKGROUND_TASKS_PATH) return null;
  const openBackgroundTasks = canOpenBackgroundTasks ? () => navigate(BACKGROUND_TASKS_PATH) : undefined;
  if (!job) {
    if (!openBackgroundTasks) return null;
    return (
      <StatusItem
        label={t("bulkJobs.page.title")}
        dot="muted"
        tooltip={t("statusFooter.noBackgroundTasks")}
        onClick={openBackgroundTasks}
      />
    );
  }

  const isRunning = bulkJobStatus(job) === "running";
  const taskLabel = bulkJobLabel(job);
  const task = t(`bulkJobs.task.${taskLabel}`, { name: job.subjectName, target: job.targetName ?? "" });
  const status = isRunning
    ? t(`bulkJobs.status.${taskLabel}`, { percent: bulkJobPercent(job) })
    : t("bulkJobs.page.status.waiting");
  const otherCount = unfinishedJobs.length - 1;
  return (
    <StatusItem
      label={otherCount > 0 ? t("statusFooter.bulkJobWithOthers", { status, count: otherCount }) : status}
      dot={isRunning ? "warning" : "muted"}
      tooltip={
        isRunning
          ? `${task}. ${t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount })}`
          : t("bulkJobs.tray.waitingFor", { task })
      }
      onClick={openBackgroundTasks}
    />
  );
}

function SorterStatusItem() {
  const { t } = useTranslation("common");
  const { t: tScanner } = useTranslation("scanner");
  const toast = useStationToast();
  const { isConnected, isReady, firmwareVersion, checkFirmwareVersion } =
    useSerial();
  const { station } = useStation();
  const hostState = useHostStationSession(station.id);
  const hostOwnsStation = hostState !== null && piScanHoldsPort(hostState);
  const latestFirmwareVersion = useLatestFirmwareVersion();
  const entries = useCommLog();
  const commLogRef = useStickToBottom(entries);

  const dot = hostOwnsStation
    ? hostState.phase === "paused" || hostState.stopping
      ? "warning"
      : "success"
    : !isConnected
      ? "muted"
      : !isReady
        ? "warning"
        : "success";
  const label =
    isConnected && firmwareVersion
      ? t("statusFooter.sorterWithVersion", { version: firmwareVersion })
      : t("statusFooter.sorter");
  const statusText = hostOwnsStation
    ? piScanStatusText(tScanner, hostState)
    : !isConnected
      ? t("statusFooter.sorterDisconnected")
      : !isReady
        ? t("statusFooter.sorterSelfTest")
        : firmwareVersion
          ? t("statusFooter.sorterReadyWithVersion", { version: firmwareVersion })
          : t("statusFooter.sorterReady");

  const handleCheckFirmware = async () => {
    const toastId = toast.loading(t("statusFooter.firmwareChecking"));
    const result = await checkFirmwareVersion();
    if (result.status === "ok") {
      if (isFirmwareVersionOutdated(result.version, latestFirmwareVersion)) {
        toast.warning(
          t("statusFooter.firmwareOutdated", {
            version: result.version,
            latest: latestFirmwareVersion,
          }),
          { id: toastId },
        );
      } else {
        toast.success(
          t("statusFooter.firmwareUpToDate", { version: result.version }),
          { id: toastId },
        );
      }
      return;
    }
    const message = {
      noVersion: t("statusFooter.firmwareNoVersion"),
      noResponse: t("statusFooter.firmwareNoResponse"),
      busy: t("statusFooter.firmwareBusy"),
      disconnected: t("statusFooter.sorterDisconnected"),
    }[result.status];
    toast.error(message, { id: toastId });
  };

  const handleCopy = async () => {
    if (entries.length === 0) {
      toast.error(tScanner("serial.commLogEmpty"));
      return;
    }
    try {
      await navigator.clipboard.writeText(formatCommLog(entries));
      toast.success(tScanner("serial.commLogCopied"));
    } catch {
      toast.error(tScanner("serial.commLogCopyFailed"));
    }
  };

  return (
    <Popover>
      <PopoverTrigger className="flex items-center gap-1.5 cursor-pointer hover:text-foreground transition-colors">
        <StatusDot variant={dot} />
        <span className="text-xs text-foreground/70">{label}</span>
        <span className="sr-only">{statusText}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-96 gap-2">
        <div className="flex items-center justify-between gap-2">
          <PopoverTitle className="truncate">{statusText}</PopoverTitle>
          <div className="flex items-center gap-1 shrink-0">
            {isConnected && !hostOwnsStation && (
              <Button variant="outline" onClick={handleCheckFirmware}>
                {t("statusFooter.checkFirmware")}
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopy}
              title={tScanner("serial.copyCommunication")}
              aria-label={tScanner("serial.copyCommunication")}
            >
              <IconCopy />
            </Button>
          </div>
        </div>
        <ScrollArea
          viewportRef={commLogRef}
          className="h-56 rounded-lg bg-foreground/6"
        >
          {entries.length === 0 ? (
            <p className="p-2 text-xs text-foreground/70">
              {tScanner("serial.commLogEmpty")}
            </p>
          ) : (
            <CommLogEntries entries={entries} />
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}

function HealthStatusItem() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data } = useHealthQuery();

  if (pathname === "/app/health") return null;

  const failedChecks =
    data?.checks.filter((check) => check.status === "error") ?? [];
  const dot = !data ? "muted" : data.healthy ? "success" : "error";
  const label = !data
    ? t("statusFooter.health")
    : data.healthy
      ? t("statusFooter.healthOk")
      : t("statusFooter.healthIssues", { count: failedChecks.length });
  const tooltip = !data
    ? t("statusFooter.healthChecking")
    : data.healthy
      ? t("statusFooter.healthOkTooltip")
      : t("statusFooter.healthIssuesTooltip", {
          names: failedChecks.map((check) => check.name).join(", "),
        });

  return (
    <Tooltip>
      <TooltipTrigger
        onClick={() => navigate("/app/health")}
        className="flex items-center gap-1.5 cursor-pointer hover:text-foreground transition-colors"
      >
        <StatusDot variant={dot} />
        <span className="text-xs text-foreground/70">{label}</span>
        <span className="sr-only">{tooltip}</span>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

function NoCardGamesStatusItem() {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { isStaff } = useRole();
  const { data: coverage } = useQuery(gameCoverageQueryOptions);

  const hasCardGames = coverage?.some((game) => game.cardCount > 0) ?? true;
  if (hasCardGames || pathname === GAMES_ADMIN_PATH) return null;

  const tooltip = isStaff
    ? t("statusFooter.noCardGamesTooltip")
    : t("statusFooter.noCardGamesMemberTooltip");

  return (
    <Tooltip>
      <TooltipTrigger
        onClick={isStaff ? () => navigate(GAMES_ADMIN_PATH) : undefined}
        className={`flex items-center gap-1.5 transition-colors ${
          isStaff ? "cursor-pointer hover:text-foreground" : "cursor-default"
        }`}
      >
        <StatusDot variant="error" />
        <span className="text-xs text-foreground/70">
          {t("statusFooter.noCardGames")}
        </span>
        <span className="sr-only">{tooltip}</span>
      </TooltipTrigger>
      <TooltipContent side="top">{tooltip}</TooltipContent>
    </Tooltip>
  );
}

export function StatusFooter() {
  const { t } = useTranslation("common");
  const { status: cameraStatus } = useCameraContext();
  const { totalCount, totalValue } = useCollectionCardsSummary();

  const cameraDot =
    cameraStatus === "ready"
      ? "success"
      : cameraStatus === "error"
        ? "error"
        : cameraStatus === "requesting"
          ? "warning"
          : "muted";

  const cameraTooltip =
    cameraStatus === "ready"
      ? t("statusFooter.cameraConnected")
      : cameraStatus === "error"
        ? t("statusFooter.cameraError")
        : cameraStatus === "requesting"
          ? t("statusFooter.cameraRequesting")
          : t("statusFooter.cameraNone");

  return (
    <div className="flex items-center gap-3 text-foreground/70">
      <div className="flex items-center gap-3">
        <StatusItem
          label={t("statusFooter.camera")}
          dot={cameraDot}
          tooltip={cameraTooltip}
        />
        <SorterStatusItem />
        <SyncStatusItem />
        <BulkJobStatusItem />
        <HealthStatusItem />
        <NoCardGamesStatusItem />
      </div>
      {totalCount > 0 && (
        <>
          <FooterDivider />
          <p className="text-xs tabular-nums">
            <Trans
              t={t}
              i18nKey="statusFooter.cardTotal"
              count={totalCount}
              components={{
                cards: <CompactCount value={totalCount} />,
                total: <CompactPrice value={totalValue} />,
              }}
            />
          </p>
        </>
      )}
    </div>
  );
}
