import {
  bulkJobLabel,
  canDismissFailedBulkJob,
  finishedBulkJobCount,
  hasScanPhotoZipDownload,
  isBulkJobWaiting,
} from "@magic-vault/shared";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useToast } from "@/components/ui/toast-provider";
import { retryBulkJob } from "@/features/bulk-jobs/api/bulk-jobs";
import { useScanPhotoZipDownload } from "@/features/bulk-jobs/api/use-scan-photo-zip-download";
import { useUndoReprice } from "@/features/bulk-jobs/api/use-undo-reprice";
import { bulkJobHref } from "@/features/bulk-jobs/lib/bulk-job-href";
import { useTheme } from "@/hooks/use-theme";
import { formatDateTime } from "@/lib/dates";
import { SPACING, SURFACE_RADIUS } from "@/lib/constants/theme";
import type {
  BulkJobAlertProps,
  BulkJobNoticeActionsProps,
  BulkJobNoticeAlertProps,
  BulkJobRetryButtonProps,
} from "@/lib/interfaces/bulk-jobs";

export function BulkJobRetryButton({ job }: BulkJobRetryButtonProps) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [isRetrying, setIsRetrying] = useState(false);
  const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, { name: job.subjectName, target: job.targetName ?? "" });
  const retry = async () => {
    setIsRetrying(true);
    try {
      await retryBulkJob(job.guid);
    } catch (error) {
      const message = error instanceof Error ? error.message : t("bulkJobs.retryFailed");
      showToast({ message, tone: "destructive" });
      AccessibilityInfo.announceForAccessibility(message);
    } finally {
      setIsRetrying(false);
    }
  };
  return (
    <Button
      variant="secondary"
      label={t("bulkJobs.retry")}
      accessibilityLabel={t("bulkJobs.tray.retryFor", { task })}
      loading={isRetrying}
      onPress={() => void retry()}
    />
  );
}

export function BulkJobNoticeActions({ job, onUndone }: BulkJobNoticeActionsProps) {
  const { t } = useTranslation();
  const undoReprice = useUndoReprice();
  const photoZipDownload = useScanPhotoZipDownload();
  const task = t(`bulkJobs.finished.${bulkJobLabel(job)}`, { name: job.subjectName, target: job.targetName ?? "" });
  const changedCount = finishedBulkJobCount(job);
  const { undoRunId } = job;
  return (
    <>
      {hasScanPhotoZipDownload(job) ? (
        <Button
          variant="secondary"
          label={t("bulkJobs.download")}
          accessibilityLabel={t("bulkJobs.downloadFor", { task })}
          loading={photoZipDownload.isPending}
          onPress={() => photoZipDownload.mutate(job.guid)}
        />
      ) : null}
      {undoRunId ? (
        <Button
          variant="secondary"
          label={t("bulkJobs.tray.undo")}
          loading={undoReprice.isPending}
          onPress={() => undoReprice.mutate({ runId: undoRunId, changedCount }, { onSuccess: onUndone })}
        />
      ) : null}
    </>
  );
}

export function BulkJobAlert({ job, detail, onDismiss }: BulkJobAlertProps) {
  const { t } = useTranslation();
  const colors = useTheme();
  const task = t(`bulkJobs.task.${bulkJobLabel(job)}`, { name: job.subjectName, target: job.targetName ?? "" });
  const counts = t("bulkJobs.counts", { processed: job.processedCount, total: job.totalCount });
  const isWaiting = isBulkJobWaiting(job);
  return (
    <View
      style={{
        gap: SPACING.sm,
        padding: SPACING.lg,
        borderRadius: SURFACE_RADIUS,
        borderCurve: "continuous",
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Icon
          name={job.hasFailed ? "warning" : "refresh"}
          size={18}
          color={job.hasFailed ? colors.destructiveForeground : colors.infoForeground}
        />
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText size="sm">{job.hasFailed ? t("bulkJobs.failedTitle", { task }) : task}</AppText>
          <AppText size="xs" tone="secondary">
            {isWaiting ? t("bulkJobs.tray.waiting") : counts}
          </AppText>
          {detail ? (
            <AppText size="xs" tone="secondary">
              {detail}
            </AppText>
          ) : null}
        </View>
      </View>
      {!job.hasFailed && !isWaiting ? (
        <View style={{ flexDirection: "row" }}>
          <ProgressBar
            fraction={job.processedCount / Math.max(job.totalCount, 1)}
            accessibilityValue={{ min: 0, max: job.totalCount, now: job.processedCount, text: counts }}
          />
        </View>
      ) : null}
      {job.hasFailed ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
          <BulkJobRetryButton job={job} />
          {canDismissFailedBulkJob(job) ? (
            <Button
              variant="ghost"
              label={t("bulkJobs.tray.dismiss")}
              accessibilityLabel={t("bulkJobs.tray.dismissFor", { task })}
              onPress={onDismiss}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

export function BulkJobNoticeAlert({ notice, onDismiss, onOpen }: BulkJobNoticeAlertProps) {
  const { t, i18n } = useTranslation();
  const colors = useTheme();
  const { job, finishedAt } = notice;
  const label = bulkJobLabel(job);
  const task = t(`bulkJobs.finished.${label}`, { name: job.subjectName, target: job.targetName ?? "" });
  const count = finishedBulkJobCount(job);
  return (
    <View
      style={{
        gap: SPACING.sm,
        padding: SPACING.lg,
        borderRadius: SURFACE_RADIUS,
        borderCurve: "continuous",
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <View style={{ flexDirection: "row", gap: SPACING.sm }}>
        <Icon name="check" size={18} color={colors.successForeground} />
        <View style={{ flex: 1, gap: SPACING.xs }}>
          <AppText size="sm">{task}</AppText>
          <AppText size="xs" tone="secondary">
            {t(label === "reprice" ? "bulkJobs.tray.pricesChanged" : "bulkJobs.finishedDescription", { count })}
          </AppText>
          <AppText size="xs" tone="secondary">
            {formatDateTime(finishedAt, i18n.language)}
          </AppText>
        </View>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm }}>
        {bulkJobHref(job) ? (
          <Button
            variant="secondary"
            label={t("bulkJobs.open")}
            accessibilityLabel={t("bulkJobs.tray.openFor", { task })}
            onPress={onOpen}
          />
        ) : null}
        <BulkJobNoticeActions job={job} onUndone={onDismiss} />
        <Button
          variant="ghost"
          label={t("bulkJobs.tray.dismiss")}
          accessibilityLabel={t("bulkJobs.tray.dismissFor", { task })}
          onPress={onDismiss}
        />
      </View>
    </View>
  );
}
