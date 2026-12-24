import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { SectionHeader } from "@/components/ui/section-header";
import { useCalibrationTransfer } from "@/features/calibration/api/use-calibration-transfer";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { useDataSectionOn } from "@/hooks/use-data-section-on";
import { BUSY_PHASES } from "@/lib/constants/sorter";
import { SPACING } from "@/lib/constants/theme";
import type { SavedCalibrationSectionProps } from "@/lib/interfaces/calibration";

export function SavedCalibrationSection({ device }: SavedCalibrationSectionProps) {
  const { t } = useTranslation();
  const sorter = useSorter();
  const showsHistory = useDataSectionOn("changeHistory");
  const transfer = useCalibrationTransfer(device);
  const isSorterBusy = (BUSY_PHASES as readonly string[]).includes(sorter.phase);

  return (
    <View style={{ gap: SPACING.sm }}>
      <SectionHeader title={t("calibration.saved.title")} />
      <ListGroup>
        {showsHistory ? (
          <ListRow
            icon="clock"
            title={t("calibration.saved.history")}
            subtitle={t("calibration.saved.historyDescription")}
            onPress={() => router.push("/calibrate/history")}
          />
        ) : null}
        <ListRow
          icon="copy"
          title={t("calibration.saved.copy")}
          subtitle={t("calibration.saved.copyDescription")}
          disabled={transfer.isBusy}
          onPress={transfer.copy}
        />
        <ListRow
          icon="share"
          title={t("calibration.saved.export")}
          subtitle={t("calibration.saved.exportDescription")}
          disabled={transfer.isBusy}
          onPress={transfer.share}
        />
        <ListRow
          icon="upload"
          title={transfer.isImporting ? t("calibration.saved.importing") : t("calibration.saved.import")}
          subtitle={t("calibration.saved.importRowDescription")}
          disabled={transfer.isBusy || isSorterBusy}
          onPress={transfer.chooseFile}
        />
      </ListGroup>
    </View>
  );
}
