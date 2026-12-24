import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { PageHeader } from "@/components/ui/page-header";
import { Pill } from "@/components/ui/pill";
import { Screen } from "@/components/ui/screen";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { OfflineCalibrationCallout } from "@/features/calibration/components/offline-calibration-callout";
import { OfflineCalibrationStart } from "@/features/calibration/components/offline-calibration-start";
import { SavedCalibrationSection } from "@/features/calibration/components/saved-calibration-section";
import { useMobileSorterToolsEnabled } from "@/features/sorter/api/use-mobile-sorter-tools-enabled";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { CALIBRATION_SECTION_LINKS, CALIBRATION_TEST_PATH } from "@/lib/constants/calibration";
import { PHASE_TONES } from "@/lib/constants/sorter";

export default function CalibrationHubScreen() {
  const { t } = useTranslation();
  const sorter = useSorter();
  const target = useCalibrationTarget();
  const hasSorterTools = useMobileSorterToolsEnabled();
  return (
    <Screen
      header={
        <PageHeader
          title={t("calibration.title")}
          subtitle={target.device?.name ?? t("calibration.hubSubtitle")}
          onBack={() => router.back()}
          subtitleAccessory={<Pill tone={PHASE_TONES[sorter.phase]} label={t(`sorter.phase.${sorter.phase}`)} />}
        />
      }
    >
      <OfflineCalibrationCallout />
      {!sorter.isConnected && !target.isOffline ? (
        <Callout
          tone="warning"
          title={t("calibration.notConnectedTitle")}
          description={t("calibration.notConnectedDescription")}
          action={<Button size="sm" variant="secondary" label={t("scan.openSorter")} onPress={() => router.push("/sorter")} />}
        />
      ) : null}
      {hasSorterTools && !sorter.isConnected ? <OfflineCalibrationStart /> : null}
      <ListGroup>
        {CALIBRATION_SECTION_LINKS.map((section) => (
          <ListRow
            key={section.path}
            icon={section.icon}
            title={t(section.titleKey)}
            subtitle={t(section.descriptionKey)}
            disabled={!sorter.isConnected && !(target.isOffline && section.path !== CALIBRATION_TEST_PATH)}
            onPress={() => router.push(section.path)}
          />
        ))}
      </ListGroup>
      <ListGroup>
        <ListRow
          icon="selfTest"
          title={t("calibration.setupWizard.entryTitle")}
          subtitle={t("calibration.setupWizard.entrySubtitle")}
          disabled={!sorter.isConnected}
          onPress={() => router.push("/sorter-setup")}
        />
      </ListGroup>
      {hasSorterTools && target.device ? <SavedCalibrationSection device={target.device} /> : null}
    </Screen>
  );
}
