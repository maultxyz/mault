import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import { ListGroup } from "@/components/ui/list-group";
import { ListRow } from "@/components/ui/list-row";
import { OptionSheet } from "@/components/ui/option-sheet";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { devicesQueryOptions } from "@/features/devices/api/devices";
import { useActiveOrgId } from "@/hooks/use-org";

export function OfflineCalibrationStart() {
  const { t } = useTranslation();
  const target = useCalibrationTarget();
  const devices = useQuery(devicesQueryOptions(useActiveOrgId())).data ?? [];
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [firstDevice, ...otherDevices] = devices;
  if (!firstDevice) return null;

  const chooseSorter = () => {
    if (otherDevices.length > 0) setIsPickerOpen(true);
    else target.startOffline(firstDevice.guid);
  };
  const confirmStart = () =>
    Alert.alert(t("calibration.offline.warningTitle"), t("calibration.offline.warningDescription"), [
      { text: t("common.cancel"), style: "cancel" },
      { text: t("calibration.offline.accept"), onPress: chooseSorter },
    ]);

  return (
    <>
      <ListGroup>
        {target.isOffline ? (
          <>
            {otherDevices.length > 0 ? (
              <ListRow
                icon="sorter"
                title={t("calibration.offline.changeSorter")}
                subtitle={target.device?.name}
                onPress={() => setIsPickerOpen(true)}
              />
            ) : null}
            <ListRow icon="close" title={t("calibration.offline.stop")} onPress={target.stopOffline} />
          </>
        ) : (
          <ListRow
            icon="adjust"
            title={t("calibration.offline.start")}
            subtitle={t("calibration.offline.startDescription")}
            onPress={confirmStart}
          />
        )}
      </ListGroup>
      <OptionSheet
        visible={isPickerOpen}
        title={t("calibration.offline.chooseSorter")}
        options={devices.map((device) => ({ value: device.guid, label: device.name }))}
        selected={target.device ? [target.device.guid] : []}
        onSelect={(guid) => {
          setIsPickerOpen(false);
          target.startOffline(guid);
        }}
        onClose={() => setIsPickerOpen(false)}
      />
    </>
  );
}
