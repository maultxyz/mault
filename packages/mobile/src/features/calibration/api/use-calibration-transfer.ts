import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useTranslation } from "react-i18next";
import { Alert } from "react-native";
import {
  buildCalibrationDebugText,
  buildCalibrationExport,
  calibrationExportFilename,
  DEFAULT_CHANNEL_LAYOUT,
  parseCalibrationExport,
  serializeCalibrationExport,
  type CalibrationExport,
  type Device,
} from "@magic-vault/shared";
import { useToast } from "@/components/ui/toast-provider";
import {
  feederConfigQueryOptions,
  moduleConfigsQueryOptions,
  saveBinRoute,
  saveDevice,
  saveFeederConfig,
  saveModuleConfig,
} from "@/features/calibration/api/calibration-configs";
import { useCalibrationTarget } from "@/features/calibration/api/use-calibration-target";
import { binRoutesQueryOptions } from "@/features/devices/api/devices";
import { useSorter } from "@/features/sorter/api/use-sorter";
import { CALIBRATION_FILE_MIME_TYPES, CALIBRATION_QUERY_KEYS } from "@/lib/constants/calibration";
import { errorMessageWithReason } from "@/lib/error-reason";

export function useCalibrationTransfer(device: Device) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const sorter = useSorter();
  const { updateDevice } = useCalibrationTarget();
  const { showToast } = useToast();
  const showError = (key: string) => (error: unknown) =>
    showToast({ message: errorMessageWithReason(t(key), error, t), tone: "destructive" });

  const loadSavedCalibration = async () => {
    const [configs, feederConfig, binRoutes] = await Promise.all([
      queryClient.fetchQuery(moduleConfigsQueryOptions(device.guid)),
      queryClient.fetchQuery(feederConfigQueryOptions(device.guid)),
      queryClient.fetchQuery(binRoutesQueryOptions(device.guid)),
    ]);
    return {
      channelLayout: device.channelLayout ?? DEFAULT_CHANNEL_LAYOUT,
      moduleCount: device.moduleCount,
      configs,
      feederConfig,
      binRoutes,
    };
  };

  const copy = useMutation({
    mutationFn: async () => {
      await Clipboard.setStringAsync(
        buildCalibrationDebugText({
          ...(await loadSavedCalibration()),
          feederStopPulse: device.feederStopPulse ?? null,
          firmwareVersion: sorter.firmwareVersion,
          board: sorter.board,
        }),
      );
    },
    onSuccess: () => showToast({ message: t("calibration.saved.copied"), tone: "success" }),
    onError: showError("calibration.saved.copyFailed"),
  });

  const share = useMutation({
    mutationFn: async () => {
      const file = new File(Paths.cache, calibrationExportFilename(new Date()));
      if (file.exists) file.delete();
      file.create();
      file.write(serializeCalibrationExport(buildCalibrationExport(await loadSavedCalibration())));
      await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle: file.name });
    },
    onError: showError("calibration.saved.exportFailed"),
  });

  const importCalibration = useMutation({
    mutationFn: async (data: CalibrationExport) => {
      try {
        updateDevice(await saveDevice(device.guid, { moduleCount: data.moduleCount }));
        for (const { moduleNumber, calibration } of data.modules) {
          await saveModuleConfig(device.guid, moduleNumber, calibration);
        }
        await saveFeederConfig(device.guid, data.feeder);
        for (const route of data.binRoutes) await saveBinRoute(device.guid, route);
      } finally {
        await Promise.all(CALIBRATION_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      }
      await sorter.applySavedCalibration();
    },
    onSuccess: () => showToast({ message: t("calibration.saved.imported"), tone: "success" }),
    onError: showError("calibration.saved.importFailed"),
  });

  const chooseFile = useMutation({
    mutationFn: async (): Promise<CalibrationExport | null> => {
      const picked = await DocumentPicker.getDocumentAsync({ type: CALIBRATION_FILE_MIME_TYPES, copyToCacheDirectory: true });
      const asset = picked.canceled ? null : picked.assets[0];
      return asset ? parseCalibrationExport(await new File(asset.uri).text()) : null;
    },
    onSuccess: (data) => {
      if (!data) return;
      Alert.alert(
        t("calibration.saved.importTitle"),
        t("calibration.saved.importDescription", { name: device.name, count: data.moduleCount }),
        [
          { text: t("common.cancel"), style: "cancel" },
          { text: t("calibration.saved.importConfirm"), style: "destructive", onPress: () => importCalibration.mutate(data) },
        ],
      );
    },
    onError: () => showToast({ message: t("calibration.saved.importInvalid"), tone: "destructive" }),
  });

  return {
    isBusy: copy.isPending || share.isPending || chooseFile.isPending || importCalibration.isPending,
    isImporting: importCalibration.isPending,
    copy: () => copy.mutate(),
    share: () => share.mutate(),
    chooseFile: () => chooseFile.mutate(),
  };
}
