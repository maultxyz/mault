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
import { DISMISSED_ALERTS_STORAGE_KEY } from "@/lib/constants/storage-keys";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const AppAlertsContext = createContext<AppAlertsContextValue | null>(null);

export function AppAlertsProvider({ children }: { children: ReactNode }) {
  const [dismissedIds, setDismissedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DISMISSED_ALERTS_STORAGE_KEY);
      if (raw) setDismissedIds(JSON.parse(raw));
    } catch {}
  }, []);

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
      trayAlerts: alerts.filter((a) => dismissedIds[a.id]),
      portals: firmwareVersion.portal,
      dismiss: (id) =>
        setDismissedIds((prev) => {
          const next = { ...prev, [id]: true };
          try {
            localStorage.setItem(DISMISSED_ALERTS_STORAGE_KEY, JSON.stringify(next));
          } catch {}
          return next;
        }),
    }),
    [alerts, dismissedIds, firmwareVersion.portal],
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
