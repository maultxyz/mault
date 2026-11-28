import { Callout } from "@/components/callout";
import { MobileListRow } from "@/components/mobile-list-row";
import { MobileIconBadge } from "@/components/mobile-icon-badge";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { MobileSection } from "@/components/mobile-section";
import { Button } from "@/components/ui/button";
import { useSerial } from "@/features/scanner/api/use-serial";
import { MobileRecentSorters } from "@/features/scanner/components/mobile-recent-sorters";
import { MobileRemoteSorters } from "@/features/scanner/components/mobile-remote-sorters";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePiHostState } from "@/hooks/use-pi-host";
import { CALIBRATE_PATH } from "@/lib/constants/calibration";
import { usesHostHardware } from "@/lib/host";
import {
  MOBILE_CARD_CLASS,
  MOBILE_LIST_CLASS,
  MOBILE_NAV_SCROLL_PADDING_CLASS,
  MOBILE_PAGE_BODY_CLASS,
  MOBILE_PILL_BUTTON_CLASS,
  MOBILE_SCAN_PATH,
} from "@/lib/constants/nav";
import { SORTERS_OVERVIEW_PATH } from "@/lib/constants/scanner";
import { cn } from "@/lib/utils";
import {
  IconAdjustments,
  IconAlertTriangle,
  IconBluetooth,
  IconCpu,
  IconLoader2,
  IconPlugConnectedX,
  IconScan,
  IconStethoscope,
} from "@tabler/icons-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Navigate } from "react-router-dom";
import { isWebBluetoothSupported } from "@/lib/web-bluetooth";
import type { ReconnectableRecentSorter } from "@/lib/interfaces/scanner";

export default function SorterPage() {
  const { t } = useTranslation("scanner");
  const isMobile = useIsMobile();
  const serial = useSerial();
  const { piHost, piSorter, settled } = usePiHostState();
  const piConnect = settled && piHost && usesHostHardware();
  const [busy, setBusy] = useState<"connect" | "test" | "disconnect" | null>(
    null,
  );
  const [connectTarget, setConnectTarget] = useState<
    "pi" | "bluetooth" | null
  >(null);
  const [connectingGuid, setConnectingGuid] = useState<string | null>(null);
  const [connectingRecentId, setConnectingRecentId] = useState<string | null>(
    null,
  );
  const bluetoothSupported = isWebBluetoothSupported();

  if (!isMobile) return <Navigate to={SORTERS_OVERVIEW_PATH} replace />;

  const run = async (kind: "connect" | "test" | "disconnect", fn: () => Promise<unknown>) => {
    setBusy(kind);
    try {
      await fn();
    } finally {
      setBusy(null);
    }
  };

  const connectWith = async (
    target: "pi" | "bluetooth",
    fn: () => Promise<unknown>,
  ) => {
    setConnectTarget(target);
    try {
      await run("connect", fn);
    } finally {
      setConnectTarget(null);
    }
  };

  const connectRecent = async (sorter: ReconnectableRecentSorter) => {
    setConnectingRecentId(sorter.id);
    try {
      await run("connect", () =>
        sorter.transport === "usb"
          ? serial.connect({
              recentDeviceGuid: sorter.canReconnectOverUsb
                ? sorter.deviceGuid
                : undefined,
            })
          : serial.connectBluetooth({
              bluetoothDevice: sorter.bluetoothDevice ?? undefined,
            }),
      );
    } finally {
      setConnectingRecentId(null);
    }
  };

  const connectRemote = async (deviceGuid: string) => {
    setConnectingGuid(deviceGuid);
    try {
      await run("connect", () => serial.connectCloud(deviceGuid));
    } finally {
      setConnectingGuid(null);
    }
  };

  const stateLabel = !serial.isConnected
    ? t("mobileScan.sorterState.notConnected")
    : serial.sensorBlockedModule !== null
      ? t("mobileScan.sorterState.blocked")
      : serial.isReady
        ? t("mobileScan.sorterState.ready")
        : t("mobileScan.sorterState.testing");
  const stateDot = !serial.isConnected
    ? "bg-foreground/30"
    : serial.sensorBlockedModule !== null
      ? "bg-destructive"
      : serial.isReady
        ? "bg-success"
        : "bg-warning animate-pulse motion-reduce:animate-none";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MobilePageHeader
        title={t("mobileSorter.title")}
        subtitle={t("mobileSorter.subtitle")}
        backTo={MOBILE_SCAN_PATH}
      />
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto",
          MOBILE_NAV_SCROLL_PADDING_CLASS,
        )}
      >
        <div className={MOBILE_PAGE_BODY_CLASS}>
          <div className={cn(MOBILE_CARD_CLASS, "flex items-center gap-3 p-3")}>
            <MobileIconBadge className="size-10 [&_svg]:size-5">
              <IconCpu />
            </MobileIconBadge>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-heading text-sm font-semibold text-foreground">
                <span className={cn("size-2.5 shrink-0 rounded-full", stateDot)} />
                <span className="truncate">{stateLabel}</span>
              </p>
              <p className="truncate text-sm text-foreground/70">
                {serial.isConnected
                  ? [
                      serial.firmwareVersion &&
                        t("mobileSorter.firmware", {
                          version: serial.firmwareVersion,
                        }),
                      serial.board,
                      serial.transport &&
                        t(`mobileSorter.transport.${serial.transport}`),
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : t(piSorter ? "serial.piSorterUnavailable" : "mobileSorter.connectHint")}
              </p>
            </div>
          </div>

          {serial.sensorBlockedModule !== null && (
            <Callout
              variant="error"
              icon={IconAlertTriangle}
              title={t("scannerOverlay.sensorBlocked", {
                module: serial.sensorBlockedModule,
              })}
            >
              <Button
                variant="secondary"
                className={cn(MOBILE_PILL_BUTTON_CLASS, "mt-2")}
                onClick={serial.reopenSensorBlockedToast}
              >
                {t("scannerOverlay.resolveSensorBlocked")}
              </Button>
            </Callout>
          )}

          {!serial.isConnected ? (
            <div className="flex flex-col gap-2">
              {piConnect && !piSorter && (
                <Button
                  className={MOBILE_PILL_BUTTON_CLASS}
                  disabled={busy !== null}
                  onClick={() =>
                    void connectWith("pi", () => serial.connect())
                  }
                >
                  {connectTarget === "pi" ? (
                    <IconLoader2 className="animate-spin" />
                  ) : (
                    <IconCpu />
                  )}
                  {t("mobileSorter.connectPi")}
                </Button>
              )}
              {bluetoothSupported && !piSorter && (
                <Button
                  className={MOBILE_PILL_BUTTON_CLASS}
                  variant={piConnect ? "secondary" : "default"}
                  disabled={busy !== null}
                  onClick={() =>
                    void connectWith("bluetooth", () => serial.connectBluetooth())
                  }
                >
                  {connectTarget === "bluetooth" ? (
                    <IconLoader2 className="animate-spin" />
                  ) : (
                    <IconBluetooth />
                  )}
                  {t("mobileSorter.connectBluetooth")}
                </Button>
              )}
              {settled && !piConnect && !bluetoothSupported && (
                <Callout variant="info">
                  {t("mobileSorter.unsupported")}
                </Callout>
              )}
              {bluetoothSupported && !piSorter && !piConnect && (
                <MobileRecentSorters
                  disabled={busy !== null}
                  connectingId={connectingRecentId}
                  onConnect={(sorter) => void connectRecent(sorter)}
                />
              )}
              <MobileRemoteSorters
                disabled={busy !== null}
                connectingGuid={connectingGuid}
                onConnect={connectRemote}
              />
            </div>
          ) : (
            <MobileSection title={t("mobileSorter.actions")}>
              <div className={MOBILE_LIST_CLASS}>
                {serial.isReady && (
                  <MobileListRow
                    icon={<IconScan />}
                    label={t("mobileSorter.startScanning")}
                    to={MOBILE_SCAN_PATH}
                  />
                )}
                <MobileListRow
                  icon={
                    busy === "test" ? (
                      <IconLoader2 className="animate-spin" />
                    ) : (
                      <IconStethoscope />
                    )
                  }
                  label={t("mobileSorter.selfTest")}
                  description={t("mobileSorter.selfTestDescription")}
                  disabled={busy !== null}
                  onClick={() => void run("test", () => serial.runTest())}
                />
                {!piSorter && <MobileListRow
                  icon={<IconPlugConnectedX />}
                  label={t("mobileSorter.disconnect")}
                  destructive
                  disabled={busy !== null}
                  onClick={() => void run("disconnect", () => serial.disconnect())}
                />}
              </div>
            </MobileSection>
          )}

          {piConnect ? (
            <div className={MOBILE_LIST_CLASS}>
              <MobileListRow
                to={`${CALIBRATE_PATH}/calibration`}
                icon={<IconAdjustments />}
                label={t("mobileSorter.calibrate")}
                description={t("mobileSorter.calibrateOnPi")}
              />
            </div>
          ) : (
            settled && (
              <p className="text-sm text-foreground/70">
                {t("mobileSorter.calibrateOnDesktop")}
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
}
