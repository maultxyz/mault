import { router } from "expo-router";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { PinnedActionsLayout } from "@/components/ui/pinned-actions-layout";
import { ProgressBar } from "@/components/ui/progress-bar";
import { useToast } from "@/components/ui/toast-provider";
import { useSetupWizard } from "@/features/calibration/api/use-setup-wizard";
import {
  SetupFeederStep,
  SetupFeederStopStep,
  SetupIntroStep,
  SetupIrSensorsStep,
  SetupModuleCountStep,
  SetupModuleDelaysStep,
  SetupServoStep,
  SetupTestStep,
} from "@/features/calibration/components/setup-wizard-steps";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useTheme } from "@/hooks/use-theme";
import { SPACING } from "@/lib/constants/theme";

export default function SorterSetupScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const { showToast } = useToast();
  const sorter = useSorter();
  const showPushTestFailure = useCallback(
    (detail: string | null) =>
      showToast({
        message: t("calibration.setupWizard.pushTestFailed", {
          detail: detail === "unknown command" ? t("calibration.setupWizard.pushTestUnsupported") : (detail ?? t("calibration.setupWizard.noResponse")),
        }),
        tone: "destructive",
      }),
    [showToast, t],
  );
  const wizard = useSetupWizard(showPushTestFailure);
  const { step, stepIndex, steps } = wizard;
  const sectionLabel =
    step.kind === "servo"
      ? t("calibration.setupWizard.sections.module", {
          module: step.module,
          total: wizard.layout.moduleCount,
          servo: t(`calibration.servos.${step.position.servo}`),
        })
      : step.kind === "moduleDelays"
        ? t("calibration.setupWizard.sections.moduleDelays", { module: step.module, total: wizard.layout.moduleCount })
        : t(`calibration.setupWizard.sections.${step.kind}`);

  const finish = async () => {
    if (!(await wizard.finish())) return;
    showToast({ message: t("calibration.setupWizard.finished"), tone: "success" });
    router.back();
  };

  const skip = async () => {
    if (await wizard.skip()) router.back();
  };

  if (!sorter.isConnected) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <PageHeader title={t("calibration.setupWizard.title")} onBack={() => router.back()} />
        <View style={{ padding: SPACING.lg }}>
          <Callout
            tone="warning"
            title={t("calibration.notConnectedTitle")}
            description={t("calibration.notConnectedDescription")}
          />
        </View>
      </View>
    );
  }

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("calibration.setupWizard.title")}
        subtitle={sectionLabel}
        onBack={() => router.back()}
        actions={
          <Button
            size="sm"
            variant="ghost"
            label={t("calibration.setupWizard.skip")}
            loading={wizard.isFinishing && !wizard.isLast}
            onPress={() => void skip()}
          />
        }
      />
      <PinnedActionsLayout
        actionsDirection="row"
        actions={
          <>
            <Button
              style={{ flex: 1 }}
              size="lg"
              variant="secondary"
              label={t("calibration.setupWizard.back")}
              disabled={stepIndex === 0 || wizard.isAdvancing || wizard.testState === "running"}
              onPress={wizard.back}
            />
            {wizard.isLast ? (
              <Button
                style={{ flex: 1 }}
                size="lg"
                icon="check"
                label={t("calibration.setupWizard.finish")}
                loading={wizard.isFinishing}
                disabled={wizard.testState !== "passed"}
                onPress={() => void finish()}
              />
            ) : (
              <Button
                style={{ flex: 1 }}
                size="lg"
                label={t("calibration.setupWizard.next")}
                loading={wizard.isAdvancing}
                onPress={() => void wizard.next()}
              />
            )}
          </>
        }
      >
        <View style={{ gap: SPACING.xs }}>
          <ProgressBar
            fraction={(stepIndex + 1) / steps.length}
            accessibilityValue={{ min: 1, max: steps.length, now: stepIndex + 1 }}
          />
          <AppText size="xs" tone="secondary" style={{ alignSelf: "flex-end" }}>
            {t("calibration.setupWizard.stepCounter", { current: stepIndex + 1, total: steps.length })}
          </AppText>
        </View>
        {wizard.advanceFailed ? <Callout tone="destructive" title={t("calibration.setupWizard.saveFailed")} /> : null}
        {wizard.finishFailed ? <Callout tone="destructive" title={t("calibration.setupWizard.completeFailed")} /> : null}
        {step.kind === "intro" ? <SetupIntroStep /> : null}
        {step.kind === "moduleCount" ? <SetupModuleCountStep wizard={wizard} /> : null}
        {step.kind === "servo" ? (
          <SetupServoStep
            key={`${step.module}:${step.position.calKey}`}
            wizard={wizard}
            module={step.module}
            position={step.position}
          />
        ) : null}
        {step.kind === "moduleDelays" ? <SetupModuleDelaysStep wizard={wizard} module={step.module} /> : null}
        {step.kind === "irSensors" ? <SetupIrSensorsStep wizard={wizard} /> : null}
        {step.kind === "feederStop" ? <SetupFeederStopStep wizard={wizard} /> : null}
        {step.kind === "feeder" ? <SetupFeederStep wizard={wizard} /> : null}
        {step.kind === "test" ? <SetupTestStep wizard={wizard} /> : null}
      </PinnedActionsLayout>
    </View>
  );
}
