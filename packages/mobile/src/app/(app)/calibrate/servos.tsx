import { router, useNavigation, usePreventRemove } from "expo-router";
import { useTranslation } from "react-i18next";
import { isFirmwareFeatureSupported } from "@magic-vault/shared";
import { AccessibilityInfo, Alert, ScrollView, View } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { SaveBar } from "@/components/ui/save-bar";
import { SectionHeader } from "@/components/ui/section-header";
import { useCalibration } from "@/features/calibration/api/use-calibration";
import { useRollerCleaning } from "@/features/calibration/api/use-roller-cleaning";
import { OfflineCalibrationCallout } from "@/features/calibration/components/offline-calibration-callout";
import { FeederPanel } from "@/features/calibration/components/feeder-panel";
import { ModuleCard } from "@/features/calibration/components/module-card";
import { ModuleCardSkeleton } from "@/features/calibration/components/module-card-skeleton";
import { useRetractCard } from "@/features/sorter/api/use-retract-card";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useTheme } from "@/hooks/use-theme";
import { PHASE_TONES } from "@/lib/constants/sorter";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";

export default function CalibrateScreen() {
  const { t } = useTranslation();
  const colors = useTheme();
  const navigation = useNavigation();
  const sorter = useSorter();
  const target = useCalibrationTarget();
  const state = useCalibration();
  const retract = useRetractCard();
  const rollers = useRollerCleaning(
    state.isReady && !state.isTesting && !retract.isRetracting,
    state.feederValues.speed,
  );
  const canEmergencyStop = isFirmwareFeatureSupported(sorter.firmwareVersion, "emergencyStop");
  const stopSorter = () => {
    AccessibilityInfo.announceForAccessibility(t("scan.pause.emergency-stop.title"));
    void sorter.sendEmergencyStop();
  };

  usePreventRemove(state.isDirty && !state.isSaving, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("calibration.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      {
        text: t("common.discard"),
        style: "destructive",
        onPress: () => {
          state.discard();
          navigation.dispatch(data.action);
        },
      },
    ]);
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <PageHeader
        title={t("calibration.sections.servos.title")}
        subtitle={target.device?.name ?? t("calibration.subtitle")}
        onBack={() => router.back()}
        subtitleAccessory={<Pill tone={PHASE_TONES[sorter.phase]} label={t(`sorter.phase.${sorter.phase}`)} />}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: SCREEN_GUTTER, paddingTop: SCREEN_GUTTER, paddingBottom: SPACING.xxl, gap: SPACING.lg + SPACING.xs }}>
        <OfflineCalibrationCallout />
        {!sorter.isConnected && !target.isOffline ? (
          <Callout
            tone="warning"
            title={t("calibration.notConnectedTitle")}
            description={t("calibration.notConnectedDescription")}
            action={<Button size="sm" variant="secondary" label={t("scan.openSorter")} onPress={() => router.push("/sorter")} />}
          />
        ) : null}

        <View style={{ gap: SPACING.sm }}>
          {sorter.phase === "testing" && canEmergencyStop ? (
            <Button
              size="lg"
              variant="destructive"
              icon="handStop"
              label={t("scan.emergencyStop")}
              accessibilityHint={t("scan.emergencyStopHint")}
              onPress={stopSorter}
            />
          ) : null}
          {(sorter.error?.code === "emergency-stopped" || sorter.error?.code === "emergency-stop-reset-failed") &&
          sorter.isConnected ? (
            <Callout
              tone="destructive"
              title={t(`sorter.errors.${sorter.error.code}.title`)}
              description={t(`sorter.errors.${sorter.error.code}.description`)}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  icon="refresh"
                  label={t("sorter.resetEmergencyStop")}
                  loading={sorter.resettingEmergencyStop}
                  onPress={() => void sorter.resetEmergencyStop()}
                />
              }
            />
          ) : null}
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              icon="selfTest"
              label={state.isTesting ? t("calibration.testing") : t("calibration.runTest")}
              loading={state.isTesting}
              disabled={!sorter.isConnected || state.isUnconfigured}
              onPress={() => void state.handleTest()}
            />
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              label={t("calibration.feed")}
              disabled={!state.isReady}
              onPress={() => void state.handleFeed()}
            />
          </View>
          <View style={{ flexDirection: "row", gap: SPACING.sm }}>
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              icon="arrowDown"
              label={t("calibration.dropCard")}
              disabled={!state.isReady}
              onPress={state.handleDropCard}
            />
            <Button
              style={{ flex: 1 }}
              variant="secondary"
              icon="arrowUp"
              label={t("calibration.retractCard")}
              loading={retract.isRetracting}
              disabled={!state.isReady || retract.retractLockedReason !== null}
              onPress={() => void retract.retractCard(state.applyDraftsToDevice)}
            />
          </View>
          {rollers.isRollerCleaningEnabled ? (
            <Button
              variant={rollers.isCleaningRollers ? "primary" : "secondary"}
              icon={rollers.isCleaningRollers ? "stop" : "spray"}
              label={t(rollers.isCleaningRollers ? "calibration.rollerCleaning.stop" : "calibration.rollerCleaning.start")}
              disabled={!rollers.isCleaningRollers && (!state.isReady || state.isTesting || retract.isRetracting)}
              onPress={rollers.isCleaningRollers ? rollers.stopCleaningRollers : rollers.startCleaningRollers}
            />
          ) : null}
          {rollers.isCleaningRollers ? (
            <Callout
              tone="warning"
              title={t("calibration.rollerCleaning.activeTitle")}
              description={t("calibration.rollerCleaning.activeDescription")}
            />
          ) : null}
          {retract.retractLockedReason ? (
            <AppText size="xs" tone="secondary">
              {retract.retractLockedReason}
            </AppText>
          ) : null}
          {state.isUnconfigured ? (
            <AppText size="xs" tone="secondary">
              {t("calibration.calibrateBeforeTest")}
            </AppText>
          ) : sorter.isConnected && !state.isReady ? (
            <AppText size="xs" tone="secondary">
              {t("calibration.testBeforeControls")}
            </AppText>
          ) : null}
        </View>

        <SectionHeader
          title={t("calibration.modules")}
          action={
            <Button
              size="sm"
              variant="ghost"
              icon="refresh"
              label={t("calibration.resetServosToDefaults")}
              disabled={!state.canCalibrate}
              onPress={state.handleResetServosToDefaults}
            />
          }
        />
        {state.isLoading && (sorter.isConnected || target.isOffline) ? (
          <>
            <ModuleCardSkeleton />
            <ModuleCardSkeleton />
          </>
        ) : (
          state.modules.map((module) => (
            <ModuleCard key={module} module={module} state={state} firmwareVersion={sorter.firmwareVersion} />
          ))
        )}

        <FeederPanel state={state} firmwareVersion={sorter.firmwareVersion} />
      </ScrollView>
      <SaveBar
        visible={state.isDirty}
        saving={state.isSaving}
        onSave={() => void state.save()}
        onDiscard={state.discard}
        errorMessage={state.saveError ? t("calibration.servosSaveFailed") : undefined}
      />
    </View>
  );
}
