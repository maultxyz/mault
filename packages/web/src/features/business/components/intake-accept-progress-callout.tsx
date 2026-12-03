import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { resumeIntakeAccept } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business";
import type { IntakeAcceptProgressCalloutProps } from "@/lib/interfaces/business";
import { intakeAcceptPercent } from "@magic-vault/shared";
import { IconAlertTriangle, IconLoader2, IconRefresh } from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function IntakeAcceptProgressCallout({
  lotGuid,
  progress,
  destinationName,
  canRetry,
}: IntakeAcceptProgressCalloutProps) {
  const { t } = useTranslation("business");
  const run = useBusinessAction();
  const [isRetrying, setIsRetrying] = useState(false);
  const counts = {
    processed: progress.processedCount,
    total: progress.totalCount,
  };
  const steps = destinationName
    ? t("intake.acceptProgress.stepsWithLocation", { location: destinationName })
    : t("intake.acceptProgress.steps");

  const retry = async () => {
    setIsRetrying(true);
    await run(() => resumeIntakeAccept(lotGuid));
    setIsRetrying(false);
  };

  if (progress.hasFailed) {
    return (
      <Callout
        variant="error"
        icon={IconAlertTriangle}
        title={t("intake.acceptProgress.failedTitle")}
        action={
          canRetry ? (
            <Button variant="outline" disabled={isRetrying} onClick={() => void retry()}>
              {isRetrying ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconRefresh />}
              {t("intake.acceptProgress.retry")}
            </Button>
          ) : undefined
        }
      >
        {t("intake.acceptProgress.failed", counts)}
      </Callout>
    );
  }

  const percent = intakeAcceptPercent(progress);
  return (
    <Callout
      variant="info"
      icon={IconLoader2}
      title={t("intake.acceptProgress.title", { percent })}
    >
      <div className="flex flex-col gap-1.5">
        <p>{steps}</p>
        <Progress
          aria-label={t("intake.acceptProgress.progressLabel")}
          value={progress.processedCount}
          max={Math.max(progress.totalCount, 1)}
          size="sm"
        />
        <p className="tabular-nums" role="status">
          {t("intake.acceptProgress.counts", counts)}
        </p>
        <p>{t("intake.acceptProgress.leaveHint")}</p>
      </div>
    </Callout>
  );
}
