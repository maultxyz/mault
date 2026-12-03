import { intakeAcceptPercent } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ProgressBar } from "@/components/ui/progress-bar";
import { resumeIntakeAccept } from "@/features/business/api/business";
import { useBusinessAction } from "@/features/business/api/use-business-action";
import { SPACING } from "@/lib/constants/theme";
import type { IntakeAcceptProgressSectionProps } from "@/lib/interfaces/business";

export function IntakeAcceptProgressSection({
  lotGuid,
  progress,
  destinationName,
  canRetry,
}: IntakeAcceptProgressSectionProps) {
  const { t } = useTranslation();
  const { run } = useBusinessAction();
  const counts = { processed: progress.processedCount, total: progress.totalCount };

  if (progress.hasFailed) {
    return (
      <Callout
        tone="destructive"
        title={t("business.intake.acceptProgress.failedTitle")}
        description={t("business.intake.acceptProgress.failed", counts)}
        action={
          canRetry ? (
            <Button
              variant="secondary"
              icon="refresh"
              label={t("business.intake.acceptProgress.retry")}
              onPress={() => void run(() => resumeIntakeAccept(lotGuid), t("business.intake.acceptProgress.started"))}
            />
          ) : null
        }
      />
    );
  }

  return (
    <View style={{ gap: SPACING.sm }}>
      <Callout
        tone="info"
        title={t("business.intake.acceptProgress.title", { percent: intakeAcceptPercent(progress) })}
        description={
          destinationName
            ? t("business.intake.acceptProgress.stepsWithLocation", { location: destinationName })
            : t("business.intake.acceptProgress.steps")
        }
      />
      <View style={{ flexDirection: "row" }}>
        <ProgressBar
          fraction={progress.processedCount / Math.max(progress.totalCount, 1)}
          accessibilityValue={{
            min: 0,
            max: progress.totalCount,
            now: progress.processedCount,
            text: t("business.intake.acceptProgress.counts", counts),
          }}
        />
      </View>
      <AppText size="sm" tone="secondary" accessibilityLiveRegion="polite">
        {t("business.intake.acceptProgress.counts", counts)}
      </AppText>
      <AppText size="sm" tone="secondary">
        {t("business.intake.acceptProgress.leaveHint")}
      </AppText>
    </View>
  );
}
