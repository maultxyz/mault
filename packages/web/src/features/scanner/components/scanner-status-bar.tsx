import { STATUS_DOT_OFFLINE_CLASS } from "@/lib/constants/ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TorchButton } from "@/features/scanner/components/torch-button";
import { NewBoardFlashDialog } from "@/features/scanner/components/new-board-flash-dialog";
import { WifiSorterMenuItems } from "@/features/scanner/components/wifi-sorter-menu-items";
import { MAX_CONNECTED_SORTERS } from "@magic-vault/shared";
import {
  IconArrowBarToDown,
  IconArrowBarToUp,
  IconCameraSpark,
  IconDeviceUsb,
  IconDeviceUsbFilled,
  IconDownload,
  IconLoader2,
  IconPlus,
  IconQrcode,
  IconRotate2,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { CONTROL_CARDS_PATH } from "@/lib/constants/control-cards";
import type {
  ConnectionStatusPillProps,
  ScannerConnectionState,
  ScannerStatusBarProps,
} from "@/lib/interfaces/scanner";
import { SCANNER_STATUS_PILL_CLASS, SORTER_LIMIT_MESSAGE_KEYS } from "@/lib/constants/scanner";
import { cn } from "@/lib/utils";
import { ConnectSorterMenuItems } from "@/features/scanner/components/connect-sorter-menu-items";
import { CameraMenuItems } from "@/features/scanner/components/camera-menu-items";
import { useRetractCard } from "@/features/scanner/api/use-retract-card";
import {
  connectedCameraName,
  shortCameraName,
} from "@/features/scanner/lib/camera-pill-name";

function ConnectionStatusPill({
  label,
  accessibleLabel,
  stateLabel,
  state,
  icon,
  ...buttonProps
}: ConnectionStatusPillProps) {
  return (
    <Button
      variant="secondary"
      className={SCANNER_STATUS_PILL_CLASS}
      aria-label={`${accessibleLabel ?? label}: ${stateLabel}`}
      title={stateLabel}
      {...buttonProps}
    >
      {icon}
      {label}
      <span aria-hidden className="grid size-3 place-items-center">
        {state === "connecting" ? (
          <IconLoader2 className="size-3 animate-spin text-warning-foreground motion-reduce:animate-none" />
        ) : (
          <span
            className={cn(
              "size-2 rounded-full",
              state === "connected"
                ? "bg-success-foreground"
                : STATUS_DOT_OFFLINE_CLASS,
            )}
          />
        )}
      </span>
    </Button>
  );
}

export function ScannerStatusBar({
  torch,
  isCameraActive,
  isConnected,
  autoFeed,
  allowDuplicates,
  cameras,
  documentScannerOptions,
  isFlatbedSelected,
  onCalibrateFlatbed,
  isFeederSelected,
  onSetUpFeederCard,
  selectedCameraId,
  phonePairingStatus,
  scanningBlocked,
  onCameraConnect,
  onCameraDisconnect,
  onCameraSelect,
  onOpenPhonePairing,
  onScannerConnect,
  onScannerConnectBluetooth,
  onScannerConnectCloud,
  bluetoothSupported,
  onScannerDisconnect,
  onScannerRetry,
  onCalibrate,
  isReady,
  isClearingDevice,
  isResettingDevice,
  onClearDevice,
  onResetDevice,
  onAutoFeedChange,
  onAllowDuplicatesChange,
  onConnectAnotherUsb,
  onConnectAnotherBluetooth,
  onConnectAnotherCloud,
  canConnectAnotherSorter,
  sorterLimitReason,
  onUpgrade,
  handScan,
  onHandScanChange,
  handScanBins,
  onHandScanBinsChange,
}: ScannerStatusBarProps) {
  const { t } = useTranslation("scanner");
  const { retractCard, isRetracting, retractLockedReason } = useRetractCard();
  const navigate = useNavigate();
  const [flashDialogOpen, setFlashDialogOpen] = useState(false);
  const webSerialSupported =
    typeof navigator !== "undefined" && !!navigator.serial;
  const cameraState: ScannerConnectionState =
    isCameraActive || phonePairingStatus === "connected"
      ? "connected"
      : phonePairingStatus === "waiting"
        ? "connecting"
        : "disconnected";
  const cameraName = isCameraActive
    ? connectedCameraName(cameras, documentScannerOptions, selectedCameraId)
    : null;
  const cameraPillLabel = cameraName
    ? shortCameraName(cameraName)
    : t("scannerMenu.camera");
  const cameraPillAccessibleLabel = cameraName
    ? `${t("scannerMenu.camera")} ${cameraName}`
    : undefined;
  const sorterState: ScannerConnectionState = !isConnected
    ? "disconnected"
    : isReady
      ? "connected"
      : "connecting";

  return (
    <div className="pointer-events-none absolute inset-x-2 top-2 z-40 flex flex-wrap gap-1.5 *:pointer-events-auto">
      {onCameraConnect ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <ConnectionStatusPill
                label={cameraPillLabel}
                accessibleLabel={cameraPillAccessibleLabel}
                stateLabel={t(`scannerMenu.connectionStates.${cameraState}`)}
                state={cameraState}
                icon={<IconCameraSpark />}
                data-tour="camera-status"
              />
            }
          />
          <DropdownMenuContent
            align="start"
            className="w-auto min-w-56 whitespace-nowrap"
          >
            <CameraMenuItems
              isCameraActive={isCameraActive}
              cameras={cameras}
              documentScannerOptions={documentScannerOptions}
              isFlatbedSelected={isFlatbedSelected}
              selectedCameraId={selectedCameraId}
              phonePairingStatus={phonePairingStatus}
              scanningBlocked={scanningBlocked}
              onCameraConnect={onCameraConnect}
              onCameraDisconnect={onCameraDisconnect}
              onCameraSelect={onCameraSelect}
              onCalibrateFlatbed={onCalibrateFlatbed}
              isFeederSelected={isFeederSelected}
              onSetUpFeederCard={onSetUpFeederCard}
              onOpenPhonePairing={onOpenPhonePairing}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <ConnectionStatusPill
          label={cameraPillLabel}
          accessibleLabel={cameraPillAccessibleLabel}
          stateLabel={t(`scannerMenu.connectionStates.${cameraState}`)}
          state={cameraState}
          icon={<IconCameraSpark />}
          data-tour="camera-status"
        />
      )}
      <TorchButton torch={torch} variant="secondary" className={SCANNER_STATUS_PILL_CLASS} />
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <ConnectionStatusPill
              label={t("scannerMenu.sorter")}
              stateLabel={t(`scannerMenu.connectionStates.${sorterState}`)}
              state={sorterState}
              icon={isConnected ? <IconDeviceUsbFilled /> : <IconDeviceUsb />}
              data-tour="sorter-status"
            />
          }
        />
        <DropdownMenuContent align="start" className="w-64">
          {isConnected ? (
            <>
              <DropdownMenuCheckboxItem
                checked={autoFeed}
                onCheckedChange={onAutoFeedChange}
              >
                {t("scannerMenu.autoFeed")}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={allowDuplicates}
                onCheckedChange={onAllowDuplicatesChange}
              >
                {t("scannerMenu.allowDuplicates")}
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onCalibrate}>
                {t("scannerMenu.calibrate")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!isReady || isClearingDevice}
                onClick={onClearDevice}
              >
                <IconArrowBarToDown />
                {t("scannerMenu.clearDevice")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={
                  !isReady || isRetracting || retractLockedReason !== null
                }
                title={retractLockedReason ?? undefined}
                onClick={() => void retractCard()}
              >
                <IconArrowBarToUp />
                {t("scannerMenu.retractCard")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!isReady || isResettingDevice}
                onClick={onResetDevice}
              >
                <IconRotate2 />
                {t("scannerMenu.resetToNeutral")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onScannerRetry}>
                {t("scannerMenu.retryConnection")}
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                onClick={onScannerDisconnect}
              >
                {t("disconnect")}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {canConnectAnotherSorter ? (
                <>
                  <DropdownMenuItem onClick={onConnectAnotherUsb}>
                    <IconPlus />
                    {t("scannerMenu.connectAnotherUsb")}
                  </DropdownMenuItem>
                  {bluetoothSupported && (
                    <DropdownMenuItem onClick={onConnectAnotherBluetooth}>
                      <IconPlus />
                      {t("scannerMenu.connectAnotherBluetooth")}
                    </DropdownMenuItem>
                  )}
                  <WifiSorterMenuItems
                    onSelect={onConnectAnotherCloud}
                    triggerContent={
                      <>
                        <IconPlus />
                        {t("scannerMenu.connectAnotherWifi")}
                      </>
                    }
                  />
                </>
              ) : sorterLimitReason !== "plan" ? (
                <DropdownMenuItem disabled>
                  <IconPlus />
                  {t(`${SORTER_LIMIT_MESSAGE_KEYS[sorterLimitReason]}.title`, {
                    max: MAX_CONNECTED_SORTERS,
                  })}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={onUpgrade}>
                  <IconPlus />
                  {t("scannerMenu.connectAnotherUpgrade")}
                </DropdownMenuItem>
              )}
            </>
          ) : (
            <>
              <ConnectSorterMenuItems
                disabled={scanningBlocked}
                onConnectUsb={onScannerConnect}
                onConnectBluetooth={onScannerConnectBluetooth}
                onConnectCloud={onScannerConnectCloud}
              />
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={handScan}
                onCheckedChange={onHandScanChange}
              >
                {t("scannerMenu.scanWithoutSorter")}
              </DropdownMenuCheckboxItem>
              {handScan && (
                <DropdownMenuCheckboxItem
                  checked={allowDuplicates}
                  onCheckedChange={onAllowDuplicatesChange}
                >
                  {t("scannerMenu.allowDuplicates")}
                </DropdownMenuCheckboxItem>
              )}
              {handScan && (
                <DropdownMenuCheckboxItem
                  checked={handScanBins}
                  onCheckedChange={onHandScanBinsChange}
                >
                  {t("scannerMenu.sortIntoBins")}
                </DropdownMenuCheckboxItem>
              )}
              {webSerialSupported && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFlashDialogOpen(true)}>
                    <IconDownload />
                    {t("scannerMenu.flashNewBoard")}
                  </DropdownMenuItem>
                </>
              )}
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => navigate(CONTROL_CARDS_PATH)}>
            <IconQrcode />
            {t("controlCards.openPage")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NewBoardFlashDialog
        open={flashDialogOpen}
        onOpenChange={setFlashDialogOpen}
        onConnect={() => onScannerConnect()}
      />
    </div>
  );
}
