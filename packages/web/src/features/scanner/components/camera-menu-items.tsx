import { usePiHost } from "@/hooks/use-pi-host";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenuCheckboxItem,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useCameraContext } from "@/features/scanner/api/use-camera";
import { useDocumentScanArchiveFolder } from "@/features/scanner/api/use-document-scan-archive";
import { folderDisplayName } from "@/features/scanner/lib/document-scan-bridge";
import type { CameraMenuItemsProps } from "@/lib/interfaces/scanner";
import {
  IconDeviceMobile,
  IconFolder,
  IconFolderOff,
  IconRefresh,
  IconRotateClockwise2,
  IconScan,
  IconSettings,
} from "@tabler/icons-react";
import { Link } from "react-router-dom";
import { CAMERA_SETTINGS_PATH } from "@/lib/constants/calibration";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function CameraMenuItems({
  isCameraActive,
  cameras,
  documentScannerOptions,
  isFlatbedSelected,
  selectedCameraId,
  phonePairingStatus,
  scanningBlocked,
  onCameraConnect,
  onCameraDisconnect,
  onCameraSelect,
  onCalibrateFlatbed,
  isFeederSelected,
  onSetUpFeederCard,
  onOpenPhonePairing,
}: CameraMenuItemsProps) {
  const { t } = useTranslation("scanner");
  const piHost = usePiHost();
  const { camerasInUseElsewhere, refreshCameraList, isRefreshingCameraList } =
    useCameraContext();
  const { isArchiveSupported, archiveFolder, chooseArchiveFolder, clearArchiveFolder } =
    useDocumentScanArchiveFolder();
  const isDocumentScannerSelected = documentScannerOptions.some(
    (option) => option.cameraId === selectedCameraId,
  );
  const isWebcamSelected = cameras.some(
    (camera) => camera.deviceId === selectedCameraId,
  );
  const listsWebcams =
    camerasInUseElsewhere.length > 0 ||
    (cameras.length > 0 &&
      (cameras.length > 1 || !isCameraActive || !isWebcamSelected));
  const webcamLabel = (camera: MediaDeviceInfo, index: number) =>
    camera.label || t("scannerMenu.cameraFallbackLabel", { index: index + 1 });
  const refreshListItem = (
    <DropdownMenuItem closeOnClick={false} onClick={() => void refreshCameraList()}>
      <IconRefresh
        className={cn(isRefreshingCameraList && "animate-spin motion-reduce:animate-none")}
      />
      {isRefreshingCameraList
        ? t("scannerMenu.refreshingCameraList")
        : t("scannerMenu.refreshCameraList")}
    </DropdownMenuItem>
  );

  if (piHost) return <>
    {cameras.map((camera, index) => <DropdownMenuCheckboxItem key={camera.deviceId}
      checked={camera.deviceId === selectedCameraId} disabled={scanningBlocked}
      onCheckedChange={() => onCameraSelect(camera.deviceId)}>
      {webcamLabel(camera, index)}
    </DropdownMenuCheckboxItem>)}
    {camerasInUseElsewhere.map((camera, index) => <DropdownMenuCheckboxItem key={camera.deviceId} disabled checked={false}>
      {webcamLabel(camera, index)} <Badge variant="outline">{t("scannerMenu.cameraInUseElsewhere")}</Badge>
    </DropdownMenuCheckboxItem>)}
    {!cameras.length && <DropdownMenuItem disabled>{t("camera.piUnavailable")}</DropdownMenuItem>}
    <DropdownMenuSeparator />
    {refreshListItem}
    <DropdownMenuItem render={<Link to={CAMERA_SETTINGS_PATH} />}>
      <IconSettings />
      {t("scannerMenu.cameraSettings")}
    </DropdownMenuItem>
  </>;

  return (
    <>
      {listsWebcams && (
        <>
          {cameras.map((cam, i) => (
            <DropdownMenuCheckboxItem
              key={cam.deviceId}
              disabled={scanningBlocked}
              checked={cam.deviceId === selectedCameraId}
              onCheckedChange={() => onCameraSelect(cam.deviceId)}
            >
              {webcamLabel(cam, i)}
            </DropdownMenuCheckboxItem>
          ))}
          {camerasInUseElsewhere.map((cam, i) => (
            <DropdownMenuCheckboxItem key={cam.deviceId} disabled checked={false}>
              {webcamLabel(cam, cameras.length + i)}
              <Badge variant="outline">{t("scannerMenu.cameraInUseElsewhere")}</Badge>
            </DropdownMenuCheckboxItem>
          ))}
          <DropdownMenuSeparator />
        </>
      )}
      {refreshListItem}
      {isCameraActive ? (
        <DropdownMenuItem variant="destructive" onClick={onCameraDisconnect}>
          {t("disconnect")}
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem disabled={scanningBlocked} onClick={onCameraConnect}>
          {t("connect")}
        </DropdownMenuItem>
      )}
      {documentScannerOptions.length > 0 && (
        <>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>{t("scannerMenu.documentScanners")}</DropdownMenuLabel>
            {documentScannerOptions.map((option) => (
              <DropdownMenuCheckboxItem
                key={option.cameraId}
                disabled={scanningBlocked}
                checked={option.cameraId === selectedCameraId}
                onCheckedChange={() => onCameraSelect(option.cameraId)}
              >
                {option.scanner.name}
                <Badge variant="secondary">
                  {t(`scannerMenu.documentScannerMode.${option.mode}`)}
                </Badge>
                <Badge variant="outline">{option.scanner.driver.toUpperCase()}</Badge>
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuGroup>
          {isFlatbedSelected && (
            <DropdownMenuItem onClick={onCalibrateFlatbed}>
              <IconScan />
              {t("scannerMenu.setFlatbedCardPosition")}
            </DropdownMenuItem>
          )}
          {isFeederSelected && (
            <DropdownMenuItem onClick={onSetUpFeederCard}>
              <IconRotateClockwise2 />
              {t("scannerMenu.setUpFeederCard")}
            </DropdownMenuItem>
          )}
          {isDocumentScannerSelected && isArchiveSupported && (
            <>
              <DropdownMenuItem
                title={archiveFolder ?? undefined}
                onClick={() => void chooseArchiveFolder()}
              >
                <IconFolder />
                {archiveFolder
                  ? t("scannerMenu.savingScansToFolder", {
                      folder: folderDisplayName(archiveFolder),
                    })
                  : t("scannerMenu.saveScansToFolder")}
              </DropdownMenuItem>
              {archiveFolder && (
                <DropdownMenuItem onClick={() => void clearArchiveFolder()}>
                  <IconFolderOff />
                  {t("scannerMenu.stopSavingScansToFolder")}
                </DropdownMenuItem>
              )}
            </>
          )}
        </>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={onOpenPhonePairing}>
        <IconDeviceMobile />
        {phonePairingStatus === "connected"
          ? t("scannerMenu.phoneCameraConnected")
          : t("usePhoneAsCamera")}
      </DropdownMenuItem>
      <DropdownMenuItem render={<Link to={CAMERA_SETTINGS_PATH} />}>
        <IconSettings />
        {t("scannerMenu.cameraSettings")}
      </DropdownMenuItem>
    </>
  );
}
