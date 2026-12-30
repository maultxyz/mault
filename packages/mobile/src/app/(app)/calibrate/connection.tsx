import { router, useNavigation, usePreventRemove } from "expo-router";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { FIRMWARE_FEATURE_MIN_VERSIONS, isFirmwareFeatureSupported } from "@magic-vault/shared";
import { Callout } from "@/components/ui/callout";
import { PageHeader } from "@/components/ui/page-header";
import { SaveBar } from "@/components/ui/save-bar";
import { Screen } from "@/components/ui/screen";
import { SwitchRow } from "@/components/ui/switch-row";
import { SettingsSection } from "@/features/settings/components/settings-section";
import { useDeviceTogglesDraft } from "@/features/calibration/api/use-device-toggles-draft";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { CommLogSection } from "@/features/sorter/components/comm-log-section";
import { SorterFirmwareDetails } from "@/features/sorter/components/sorter-firmware-details";

export default function CalibrationConnectionScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const sorter = useSorter();
  const target = useCalibrationTarget();
  const draft = useDeviceTogglesDraft();
  const overlappingRoutesSupported = isFirmwareFeatureSupported(sorter.firmwareVersion, "overlappingRoutes");
  const pipelinedSupported = isFirmwareFeatureSupported(sorter.firmwareVersion, "pipelinedFeed");

  usePreventRemove(draft.isDirty && !draft.isSaving, ({ data }) => {
    Alert.alert(t("common.discardTitle"), t("common.discardDescription"), [
      { text: t("common.keepEditing"), style: "cancel" },
      { text: t("common.discard"), style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const changeOverlappingRoutes = (enabled: boolean) => {
    if (!enabled) {
      draft.set("overlappingRoutes", false);
      return;
    }
    Alert.alert(
      t("calibration.connection.overlappingRoutesConfirmTitle"),
      t("calibration.connection.overlappingRoutesConfirmDescription"),
      [
        { text: t("common.cancel"), style: "cancel" },
        {
          text: t("calibration.connection.overlappingRoutesConfirm"),
          style: "destructive",
          onPress: () => draft.set("overlappingRoutes", true),
        },
      ],
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <Screen
        header={
          <PageHeader title={t("calibration.sections.connection.title")} subtitle={target.device?.name} onBack={() => router.back()} />
        }
      >
        <SettingsSection title={t("calibration.connection.title")}>
          <SwitchRow
            title={t("calibration.connection.autoConnectLabel")}
            description={t("calibration.connection.autoConnectDescription")}
            value={draft.values.autoConnect}
            onValueChange={(value) => draft.set("autoConnect", value)}
          />
          <SwitchRow
            title={t("calibration.connection.testOnConnectLabel")}
            description={t("calibration.connection.testOnConnectDescription")}
            value={draft.values.testOnConnect}
            onValueChange={(value) => draft.set("testOnConnect", value)}
          />
        </SettingsSection>
        <SettingsSection
          title={t("calibration.connection.experimentalTitle")}
          badge={t("calibration.connection.experimentalBadge")}
        >
          <SwitchRow
            title={t("calibration.connection.pipelinedFeedLabel")}
            description={
              pipelinedSupported
                ? t("calibration.connection.pipelinedFeedDescription")
                : t("calibration.firmwareRequired", { version: FIRMWARE_FEATURE_MIN_VERSIONS.pipelinedFeed })
            }
            value={draft.values.pipelinedFeed}
            disabled={!pipelinedSupported}
            onValueChange={(value) => draft.set("pipelinedFeed", value)}
          />
          {target.device?.overlappingRoutes !== undefined ? (
            <SwitchRow
              title={t("calibration.connection.overlappingRoutesLabel")}
              description={
                overlappingRoutesSupported
                  ? t("calibration.connection.overlappingRoutesDescription")
                  : t("calibration.firmwareRequired", { version: FIRMWARE_FEATURE_MIN_VERSIONS.overlappingRoutes })
              }
              value={draft.values.overlappingRoutes && draft.values.pipelinedFeed}
              disabled={!overlappingRoutesSupported || !draft.values.pipelinedFeed}
              onValueChange={changeOverlappingRoutes}
            />
          ) : null}
        </SettingsSection>
        <Callout
          tone="info"
          title={t("sorter.firmware", { version: sorter.firmwareVersion ?? "?", board: sorter.board ?? "?" })}
          description={t("calibration.connection.firmwareNote")}
        />
        <SorterFirmwareDetails />
        <CommLogSection />
      </Screen>
      <SaveBar
        visible={draft.isDirty}
        saving={draft.isSaving}
        onSave={() => void draft.save()}
        onDiscard={draft.discard}
        errorMessage={draft.saveError ? t("calibration.connectionSaveFailed") : undefined}
      />
    </View>
  );
}
