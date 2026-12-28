import { useAnnouncementAlerts } from "@/hooks/alerts/use-announcement-alerts";
import { useAppVersionAlert } from "@/hooks/alerts/use-app-version-alert";
import { useChannelLayoutAlert } from "@/hooks/alerts/use-channel-layout-alert";
import { useEmailVerificationAlert } from "@/hooks/alerts/use-email-verification-alert";
import { useFirmwareMissingAlert } from "@/hooks/alerts/use-firmware-missing-alert";
import { useFirmwareVersionAlert } from "@/hooks/alerts/use-firmware-version-alert";
import { usePiRebootAlert } from "@/hooks/alerts/use-pi-reboot-alert";
import { usePriceUpdatesAlert } from "@/hooks/alerts/use-price-updates-alert";
import { usePriceWarningsAlert } from "@/hooks/alerts/use-price-warnings-alert";
import { usePiHost } from "@/hooks/use-pi-host";
import { usePiUpdate } from "@/hooks/use-pi-update";
import { useRole } from "@/hooks/use-role";
import type { AppAlert, AppAlertsContextValue } from "@/lib/interfaces/alerts";
import { CLEARED_ALERTS_STORAGE_KEY, DISMISSED_ALERTS_STORAGE_KEY } from "@/lib/constants/storage-keys";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const AppAlertsContext = createContext<AppAlertsContextValue | null>(null);

function readStoredAlertIds(storageKey: string): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function useStoredAlertIds(storageKey: string): [Record<string, boolean>, (id: string) => void] {
  const [ids, setIds] = useState(() => readStoredAlertIds(storageKey));
  const add = useCallback(
    (id: string) =>
      setIds((previous) => {
        const next = { ...previous, [id]: true };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [storageKey],
  );
  return [ids, add];
}

export function AppAlertsProvider({ children }: { children: ReactNode }) {
  const [dismissedIds, dismiss] = useStoredAlertIds(DISMISSED_ALERTS_STORAGE_KEY);
  const [clearedIds, clear] = useStoredAlertIds(CLEARED_ALERTS_STORAGE_KEY);

  const emailVerification = useEmailVerificationAlert();
  const channelLayout = useChannelLayoutAlert();
  const piHost = usePiHost();
  const { isAdmin } = useRole();
  const piUpdate = usePiUpdate(piHost && isAdmin);
  const appVersion = useAppVersionAlert(piUpdate);
  const piReboot = usePiRebootAlert(piUpdate);
  const firmwareVersion = useFirmwareVersionAlert();
  const firmwareMissing = useFirmwareMissingAlert();
  const announcements = useAnnouncementAlerts();
  const priceUpdates = usePriceUpdatesAlert();
  const priceWarnings = usePriceWarningsAlert();

  const alerts = useMemo(
    () =>
      [
        emailVerification,
        channelLayout,
        appVersion,
        piReboot,
        firmwareVersion.alert,
        firmwareMissing,
        priceWarnings,
        priceUpdates,
        ...announcements,
      ].filter((alert): alert is AppAlert => alert !== null),
    [
      emailVerification,
      channelLayout,
      appVersion,
      piReboot,
      firmwareVersion.alert,
      firmwareMissing,
      priceWarnings,
      priceUpdates,
      announcements,
    ],
  );

  const value = useMemo<AppAlertsContextValue>(
    () => ({
      visibleAlerts: alerts.filter((a) => !dismissedIds[a.id]),
      trayAlerts: alerts.filter((a) => dismissedIds[a.id] && !clearedIds[a.id]),
      portals: firmwareVersion.portal,
      dismiss,
      clear,
    }),
    [alerts, clear, clearedIds, dismiss, dismissedIds, firmwareVersion.portal],
  );

  return (
    <AppAlertsContext.Provider value={value}>
      {children}
    </AppAlertsContext.Provider>
  );
}

export function useAppAlertsContext(): AppAlertsContextValue {
  const ctx = useContext(AppAlertsContext);
  if (!ctx) {
    throw new Error(
      "useAppAlertsContext must be used within AppAlertsProvider",
    );
  }
  return ctx;
}
