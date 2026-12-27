import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWifiSorters } from "@/features/scanner/api/use-wifi-sorters";
import { useSerial } from "@/features/scanner/api/use-serial";
import { CALIBRATE_PATH } from "@/lib/constants/calibration";
import type { ScannerOverlayProps } from "@/lib/interfaces/scanner";
import { cn } from "@/lib/utils";
import {
  IconAlertTriangle,
  IconCameraSpark,
  IconCards,
  IconDeviceMobile,
  IconDeviceUsb,
  IconDownload,
  IconHandStop,
  IconLoader2,
  IconQrcode,
  IconRefresh,
  IconScan,
} from "@tabler/icons-react";
import { cva, type VariantProps } from "class-variance-authority";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import { DOWNLOAD_PATH } from "@/lib/constants/download";
import { IS_HOSTED_INSTANCE } from "@/lib/constants/hosting";
import { ConnectSorterButtons } from "@/features/scanner/components/connect-sorter-buttons";
import { CameraMenuItems } from "@/features/scanner/components/camera-menu-items";
import { flatbedInstruction } from "@/features/scanner/lib/flatbed-instruction";
import { secondAttemptHoldText } from "@/features/scanner/lib/second-attempt";
import { SecondAttemptActions } from "@/features/scanner/components/second-attempt-actions";
import { useScanModelDownloads } from "@/features/scanner/api/use-scan-model-downloads";
import { modelDownloadText } from "@/features/scanner/lib/scan-model-downloads";
import {
  CATCH_ALL_WARNING_HIDDEN_STATUSES,
  FLATBED_OVERRIDDEN_STATUSES,
} from "@/lib/constants/scanner";
import { STATUS_PILL_ACTION_CLASS } from "@/lib/constants/colors";
import { SORTING_RULES_PATH } from "@/lib/constants/bins";
import { STATUS_CHANGE_CLASS } from "@/lib/constants/motion";
import { StatusPillChangeKeyContext } from "@/lib/status-pill-change-key-context";

const statusPill = cva(
  "border text-xs px-2 py-1 flex flex-row items-center text-foreground transition-colors duration-200",
  {
    variants: {
      placement: {
        overlay:
          "absolute bottom-1 left-1 right-1 z-30 rounded-lg backdrop-blur-3xl",
        strip: "min-h-8 rounded-card",
      },
      variant: {
        default: "bg-card border-border",
        loading: "bg-card border-border",
        warning:
          "bg-warning-strong border-warning-strong text-white animate-status-attention motion-reduce:animate-none",
        error:
          "bg-destructive-strong border-destructive-strong text-white animate-status-attention motion-reduce:animate-none",
      },
    },
    defaultVariants: { placement: "overlay", variant: "default" },
  },
);

function StatusPill({
  children,
  placement,
  variant,
  className,
}: { children?: React.ReactNode; className?: string } & VariantProps<
  typeof statusPill
>) {
  const changeKey = useContext(StatusPillChangeKeyContext);
  return (
    <div className={cn(statusPill({ placement, variant }), className)}>
      <div
        key={changeKey}
        className={cn(
          "flex min-w-0 flex-1 flex-row items-center gap-1.5 [flex-wrap:inherit]",
          STATUS_CHANGE_CLASS,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function ScannerOverlay({
  status,
  errorMessage,
  isCameraActive,
  isConnected,
  isReady,
  sensorBlockedModule,
  onResolveSensorBlocked,
  firmwareVersion,
  hasCatchAll,
  pauseReason,
  pauseFix,
  secondAttemptHold,
  autoFeed,
  cameraSource,
  phonePairingStatus,
  hasStillPhoto,
  dailyLimitReached,
  onRetryError,
  cameraMenu,
  onOpenPhonePairing,
  onConnectScanner,
  onConnectScannerBluetooth,
  onConnectScannerCloud,
  bluetoothSupported,
  handScanActive,
  tracksHandScannedCards = false,
  flatbedScan,
  lastRoutedBin,
  onEnableHandScan,
  sessionLive = false,
  sessionDetail = null,
  piReady = false,
  region = "all",
}: ScannerOverlayProps) {
  const { t } = useTranslation("scanner");
  const { isTestRunning, runTest } = useSerial();
  const hasWifiSorters = useWifiSorters(false).sorters.length > 0;
  const modelDownloads = useScanModelDownloads();
  const isPhoneMode = cameraSource === "phone";
  const pillPlacement = region === "status-strip" ? "strip" : "overlay";
  const fullOverlay = renderFullOverlay();
  const statusPillChangeKey = [
    sessionLive ? sessionDetail : "",
    status,
    pauseReason,
    secondAttemptHold ? secondAttemptHoldText(t, secondAttemptHold) : "",
    isConnected,
    handScanActive,
    sensorBlockedModule,
    errorMessage,
  ].join("|");

  if (region === "status-strip") {
    if (fullOverlay) return null;
    return (
      <div role="status" aria-live="polite">
        <StatusPillChangeKeyContext value={statusPillChangeKey}>
          {renderStatusPill() ?? <StatusPill placement={pillPlacement} />}
        </StatusPillChangeKeyContext>
      </div>
    );
  }

  if (fullOverlay) return fullOverlay;

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center"
      >
        {handScanActive && lastRoutedBin && (
          <div
            key={lastRoutedBin.at}
            className="flex flex-col items-center rounded-lg border border-primary bg-primary px-4 py-2 text-primary-foreground shadow-lg animate-in fade-in zoom-in-90 duration-300 ease-out-soft motion-reduce:animate-none"
          >
            <span className="text-xs font-medium">
              {t("scannerOverlay.handScanBinLabel")}
            </span>
            <span className="text-3xl font-bold tabular-nums">
              {t("scannerOverlay.handScanBin", {
                number: lastRoutedBin.binNumber,
              })}
            </span>
          </div>
        )}
      </div>
      {region === "all" && (
        <div role="status" aria-live="polite">
          <StatusPillChangeKeyContext value={statusPillChangeKey}>
            {renderStatusPill()}
          </StatusPillChangeKeyContext>
        </div>
      )}
    </>
  );

  function renderFullOverlay() {
    if (dailyLimitReached) {
      return (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg p-4">
          <div className="text-center text-sm text-foreground/70 max-w-56 flex flex-col items-center gap-2">
            <IconAlertTriangle className="mx-auto size-5 text-destructive" />
            <p>{t("scannerOverlay.dailyLimitReached")}</p>
            <Button nativeButton={false} role="link" render={<Link to={SETTINGS_PATHS.billing} />}>
              {t("scannerOverlay.upgradeButton")}
            </Button>
          </div>
        </div>
      );
    }

    if (!isCameraActive && !sessionLive) {
      if (cameraMenu.hostControlled) {
        return (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 p-4 text-center text-sm">
            {t("camera.piUnavailable")}
          </div>
        );
      }
      return (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg p-4">
          <div className="flex flex-col items-center gap-3 text-center max-w-56">
            <div className="flex flex-col gap-1">
              <p className="text-sm font-semibold text-foreground">
                {isPhoneMode
                  ? t("scannerOverlay.waitingForPhoneTitle")
                  : t("scannerOverlay.noCameraTitle")}
              </p>
              <p className="text-xs text-foreground/70">
                {isPhoneMode
                  ? t("scannerOverlay.waitingForPhone")
                  : t("scannerOverlay.connectCamera")}
              </p>
            </div>
            <div className="flex flex-col gap-1.5 w-full">
              {isPhoneMode ? (
                <Button onClick={onOpenPhonePairing}>
                  <IconQrcode />
                  {t("scannerOverlay.showQrCode")}
                </Button>
              ) : (
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button />}>
                    <IconCameraSpark />
                    {t("scannerOverlay.connectCameraButton")}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-auto min-w-56 whitespace-nowrap">
                    <CameraMenuItems {...cameraMenu} />
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
              {IS_HOSTED_INSTANCE && !isPhoneMode && !window.maultDesktop && (
                <Button variant="ghost" nativeButton={false} role="link" render={<Link to={DOWNLOAD_PATH} />}>
                  <IconScan />
                  {t("scannerOverlay.connectingScanner")}
                </Button>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (cameraSource === "document-scanner" && !hasStillPhoto) {
      return (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg p-4">
          <div className="text-center text-sm text-foreground/70 max-w-56">
            <IconScan className="mx-auto mb-2 size-5" />
            <p aria-live="polite">
              {flatbedScan
                ? flatbedInstruction(t, flatbedScan)
                : t("scannerOverlay.documentScannerReady")}
            </p>
          </div>
        </div>
      );
    }

    if (isPhoneMode && phonePairingStatus === "connected" && !hasStillPhoto) {
      return (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg p-4">
          <div className="text-center text-sm text-foreground/70">
            <IconDeviceMobile className="mx-auto mb-2 size-5" />
            <p>{t("scannerOverlay.phoneReadyNoPhoto")}</p>
          </div>
        </div>
      );
    }

    return null;
  }

  function renderStatusPill() {
    if (sessionLive) {
      return (
        <StatusPill
          placement={pillPlacement}
          variant={status === "paused" ? "default" : "loading"}
        >
          {status === "paused" ? (
            <IconHandStop className="size-3.5 shrink-0" />
          ) : (
            <IconLoader2 className="size-3.5 animate-spin shrink-0" />
          )}
          <span className="flex-1 truncate">{sessionDetail}</span>
        </StatusPill>
      );
    }

    if (!isConnected && !handScanActive && !piReady) {
      return (
        <StatusPill
          placement={pillPlacement}
          variant="warning"
          className="flex-wrap"
        >
          <IconDeviceUsb className="size-3.5 shrink-0" />
          <span className="min-w-0 flex-1 basis-32">
            {t("scannerOverlay.scannerNotConnected")}
          </span>
          <div className="ms-auto flex flex-wrap gap-1.5">
            <ConnectSorterButtons
              onConnectUsb={onConnectScanner}
              onConnectBluetooth={onConnectScannerBluetooth}
              onConnectCloud={onConnectScannerCloud}
              offersOtherConnections={!!bluetoothSupported || hasWifiSorters}
            />
            <Button variant="outline" className={STATUS_PILL_ACTION_CLASS} onClick={onEnableHandScan}>
              {t("scannerOverlay.scanByHand")}
            </Button>
          </div>
        </StatusPill>
      );
    }

    if (handScanActive) return renderScanStatus();

    if (isConnected && sensorBlockedModule !== null) {
      return (
        <StatusPill placement={pillPlacement} variant="error">
          <IconAlertTriangle className="size-3.5 shrink-0" />
          <span className="flex-1">
            {t("scannerOverlay.sensorBlocked", { module: sensorBlockedModule })}
          </span>
          <Button variant="outline" className={STATUS_PILL_ACTION_CLASS} onClick={onResolveSensorBlocked}>
            {t("scannerOverlay.resolveSensorBlocked")}
          </Button>
        </StatusPill>
      );
    }

    if (isConnected && !isReady && isTestRunning) {
      return (
        <StatusPill placement={pillPlacement} variant="loading">
          <IconLoader2 className="size-3.5 animate-spin shrink-0" />
          <span>{t("scannerOverlay.testingScanner")}</span>
        </StatusPill>
      );
    }

    if (isConnected && !isReady) {
      return (
        <StatusPill placement={pillPlacement} variant="warning">
          <IconAlertTriangle className="size-3.5 shrink-0" />
          <span className="flex-1">{t("scannerOverlay.notTested")}</span>
          <Button onClick={() => void runTest()}>
            {t("scannerOverlay.runTest")}
          </Button>
          <Button
            variant="outline"
            className={STATUS_PILL_ACTION_CLASS}
            nativeButton={false}
            render={<Link to={CALIBRATE_PATH} />}
          >
            {t("scannerOverlay.openSorterSetup")}
          </Button>
        </StatusPill>
      );
    }

    if (isConnected && !firmwareVersion) {
      return (
        <StatusPill placement={pillPlacement} variant="error">
          <IconAlertTriangle className="size-3.5 shrink-0" />
          <span>{t("scannerOverlay.firmwareVersionMissing")}</span>
        </StatusPill>
      );
    }

    if (!hasCatchAll && !CATCH_ALL_WARNING_HIDDEN_STATUSES.includes(status)) {
      return (
        <StatusPill placement={pillPlacement} variant="warning">
          <IconAlertTriangle className="size-3.5 shrink-0" />
          <span className="flex-1">{t("scannerOverlay.noCatchAllBin")}</span>
          <Button
            variant="outline"
            className={STATUS_PILL_ACTION_CLASS}
            nativeButton={false}
            render={<Link to={SORTING_RULES_PATH} />}
          >
            {t("scannerOverlay.setCatchAll")}
          </Button>
        </StatusPill>
      );
    }

    return renderScanStatus();
  }

  function renderScanStatus() {
    if (secondAttemptHold) {
      return (
        <StatusPill placement={pillPlacement} variant="warning">
          <IconAlertTriangle className="size-3.5 shrink-0" />
          <span className="flex-1">
            {secondAttemptHoldText(t, secondAttemptHold)}
          </span>
          <SecondAttemptActions {...secondAttemptHold} actionClassName={STATUS_PILL_ACTION_CLASS} />
        </StatusPill>
      );
    }
    if (flatbedScan && !FLATBED_OVERRIDDEN_STATUSES.includes(status)) {
      const isBusy =
        flatbedScan.step === "scanning" || flatbedScan.step === "identifying";
      return (
        <StatusPill
          placement={pillPlacement}
          variant={
            flatbedScan.step === "missed-card"
              ? "warning"
              : isBusy
                ? "loading"
                : "default"
          }
        >
          {isBusy ? (
            <IconLoader2 className="size-3.5 animate-spin shrink-0" />
          ) : (
            <IconScan className="size-3.5 shrink-0" />
          )}
          <span>{flatbedInstruction(t, flatbedScan)}</span>
        </StatusPill>
      );
    }
    if (modelDownloads.length && status !== "error" && status !== "paused") {
      return (
        <StatusPill placement={pillPlacement} variant="loading">
          <IconDownload className="size-3.5 shrink-0" />
          <span className="flex flex-1 flex-col">
            {modelDownloads.map((download) => (
              <span key={download.group}>{modelDownloadText(t, download)}</span>
            ))}
          </span>
        </StatusPill>
      );
    }
    switch (status) {
      case "initializing":
        return (
          <StatusPill placement={pillPlacement} variant="loading">
            <IconLoader2 className="size-3.5 animate-spin shrink-0" />
            <span>{t("scannerOverlay.initializing")}</span>
          </StatusPill>
        );
      case "requesting-camera":
        return (
          <StatusPill placement={pillPlacement} variant="loading">
            <IconLoader2 className="size-3.5 animate-spin shrink-0" />
            <span>{t("requestingCameraAccess")}</span>
          </StatusPill>
        );
      case "error":
        return (
          <StatusPill placement={pillPlacement} variant="error">
            <IconAlertTriangle className="size-3.5 shrink-0" />
            <span className="flex-1">
              {errorMessage || t("mobileScan.phase.error")}
            </span>
            <Button
              aria-label={t("common:a11y.retry")}
              variant="outline"
              size="icon"
              onClick={onRetryError}
              className={STATUS_PILL_ACTION_CLASS}
            >
              <IconRefresh />
            </Button>
          </StatusPill>
        );
      case "settling":
        return (
          <StatusPill placement={pillPlacement} variant="loading">
            <IconLoader2 className="size-3.5 animate-spin shrink-0" />
            <span>{t("scannerOverlay.settling")}</span>
          </StatusPill>
        );
      case "searching":
        if (tracksHandScannedCards) {
          return (
            <StatusPill placement={pillPlacement}>
              <IconCards className="size-3.5 shrink-0" />
              <span>{t("scannerOverlay.handScanNextCard")}</span>
            </StatusPill>
          );
        }
        return (
          <StatusPill placement={pillPlacement} variant="loading">
            <IconLoader2 className="size-3.5 animate-spin shrink-0" />
            <span>{t("scannerOverlay.identifyingCard")}</span>
          </StatusPill>
        );
      case "paused":
        return (
          <StatusPill
            placement={pillPlacement}
            variant={pauseReason ? "warning" : "default"}
          >
            {pauseReason && <IconAlertTriangle className="size-3.5 shrink-0" />}
            <span className={pauseFix ? "flex-1" : undefined}>
              {pauseReason
                ? t("scannerOverlay.pausedBecause", { reason: pauseReason })
                : t("scannerOverlay.paused")}
            </span>
            {pauseFix && (
              <Button
                variant={pauseReason ? "outline" : "secondary"}
                className={pauseReason ? STATUS_PILL_ACTION_CLASS : undefined}
                onClick={pauseFix.onClick}
              >
                {pauseFix.label}
              </Button>
            )}
          </StatusPill>
        );
      case "duplicate":
        return (
          <StatusPill placement={pillPlacement} variant="warning">
            <IconAlertTriangle className="size-3.5 shrink-0" />
            <span>{t("scannerOverlay.duplicate")}</span>
          </StatusPill>
        );
      case "no-match":
        return (
          <StatusPill placement={pillPlacement} variant="warning">
            <IconAlertTriangle className="size-3.5 shrink-0" />
            <span>{t("scannerOverlay.noMatch")}</span>
          </StatusPill>
        );
      default:
        if (handScanActive && cameraSource !== "document-scanner") {
          return (
            <StatusPill placement={pillPlacement}>
              <IconCards className="size-3.5 shrink-0" />
              <span>
                {t(
                  tracksHandScannedCards
                    ? "scannerOverlay.handScanDropPrompt"
                    : "scannerOverlay.handScanPrompt",
                )}
              </span>
            </StatusPill>
          );
        }
        if (!autoFeed) {
          return (
            <StatusPill placement={pillPlacement}>
              <IconHandStop className="size-3.5 shrink-0" />
              <span>{t("scannerOverlay.autoFeedOff")}</span>
            </StatusPill>
          );
        }
        return null;
    }
  }
}
