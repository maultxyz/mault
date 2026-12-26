import { DeleteDialog } from "@/components/delete-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useBilling } from "@/features/billing/api/use-billing";
import { fleetQueryOptions } from "@/features/business/api/business";
import { useDeleteDevice } from "@/features/calibration/api/use-delete-device";
import { useOrg } from "@/features/companies/api/use-organization";
import { useCollections } from "@/features/collections/api/use-collections";
import { useRecentSorters } from "@/features/scanner/api/use-recent-sorters";
import { useSorterSelection } from "@/features/scanner/api/use-sorter-selection";
import { useStations } from "@/features/scanner/api/use-stations";
import { ConnectSorterMenuOptions } from "@/features/scanner/components/connect-sorter-menu-options";
import { RenameDeviceButton } from "@/features/scanner/components/rename-device-button";
import { usePiHostState } from "@/hooks/use-pi-host";
import { appLocale, formatShortDate } from "@/lib/format";
import { SETTINGS_PATHS } from "@/lib/constants/settings";
import type {
  OfflineDeviceRowProps,
  OfflinePiRowProps,
  OfflineSorterListProps,
} from "@/lib/interfaces/stations";
import {
  IconBluetooth,
  IconCpu,
  IconPlugConnected,
  IconSettings,
  IconTrash,
  IconUsb,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function OfflineDeviceRow({ device, recentSorter, health }: OfflineDeviceRowProps) {
  const { t } = useTranslation("scanner");
  const { piSorter } = usePiHostState();
  const { getDevicePrefs, connectAnotherSorter, canConnectAnotherSorter } = useStations();
  const { collections } = useCollections();
  const { selectedKeys, toggleSelected, isSelecting } = useSorterSelection();
  const deleteDevice = useDeleteDevice();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const lastCollection = collections.find(
    (collection) => collection.guid === getDevicePrefs(device.guid)?.collectionGuid,
  );
  const deleteLabel = t("stations.overview.delete", { name: device.name });
  const details = [
    lastCollection ? t("stations.overview.lastCollection", { name: lastCollection.name }) : null,
    health ? t("stations.overview.cardsSorted", { count: health.cardsSorted, formattedCount: health.cardsSorted.toLocaleString(appLocale()) }) : null,
    health?.lastSeenAt
      ? t("stations.overview.lastSeen", { date: formatShortDate(health.lastSeenAt) })
      : recentSorter
        ? t("stations.overview.lastConnected", { date: formatShortDate(recentSorter.connectedAt) })
        : null,
  ].filter((detail): detail is string => !!detail);
  const reconnect = () => {
    if (!recentSorter) return;
    if (recentSorter.transport === "usb") {
      connectAnotherSorter("usb", undefined, recentSorter.canReconnectOverUsb ? recentSorter.deviceGuid : undefined);
    } else {
      connectAnotherSorter("bluetooth", recentSorter.bluetoothDevice ?? undefined);
    }
  };

  return (
    <li className="flex items-center gap-3 px-3 py-2.5 text-sm">
      {isSelecting && (
        <Checkbox
          checked={selectedKeys.has(device.guid)}
          onCheckedChange={() => toggleSelected(device.guid)}
          aria-label={t("stations.overview.select", { name: device.name })}
        />
      )}
      {recentSorter?.transport === "usb" ? (
        <IconUsb aria-hidden className="size-4 shrink-0 text-foreground/70" />
      ) : (
        <IconBluetooth aria-hidden className="size-4 shrink-0 text-foreground/70" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{device.name}</p>
        <p className="truncate text-xs text-foreground/70">
          {details.length > 0 ? details.join(" · ") : t("stations.overview.neverConnectedHere")}
        </p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        {!piSorter &&
          (recentSorter ? (
            <Button variant="outline" disabled={!canConnectAnotherSorter} onClick={reconnect}>
              <IconPlugConnected />
              {t("stations.overview.connect")}
            </Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" />}>
                <IconPlugConnected />
                {t("stations.overview.connect")}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <ConnectSorterMenuOptions />
              </DropdownMenuContent>
            </DropdownMenu>
          ))}
        <RenameDeviceButton device={device} />
        <Button
          size="icon"
          variant="ghost"
          aria-label={deleteLabel}
          title={deleteLabel}
          disabled={deleteDevice.isPending}
          onClick={() => setConfirmOpen(true)}
        >
          <IconTrash />
        </Button>
      </div>
      <DeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("stations.overview.deleteConfirm.title", { name: device.name })}
        description={t("stations.overview.deleteConfirm.description")}
        confirm={{ type: "name", name: device.name }}
        onConfirm={() => {
          setConfirmOpen(false);
          deleteDevice.mutate(device);
        }}
      />
    </li>
  );
}

function OfflinePiRow({ host, health }: OfflinePiRowProps) {
  const { t } = useTranslation("scanner");
  const { t: tMachines } = useTranslation("machines");

  return (
    <li className="flex items-center gap-3 px-3 py-2.5 text-sm">
      <IconCpu aria-hidden className="size-4 shrink-0 text-foreground/70" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{host.name}</p>
        <p className="text-xs text-foreground/70">
          {[
            health ? t("stations.overview.cardsSorted", { count: health.cardsSorted, formattedCount: health.cardsSorted.toLocaleString(appLocale()) }) : null,
            host.lastSeenAt ? t("stations.overview.lastSeen", { date: formatShortDate(host.lastSeenAt) }) : null,
            t("stations.overview.piOfflineHint"),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Button
        size="icon"
        variant="ghost"
        aria-label={tMachines("hub.manage")}
        title={tMachines("hub.manage")}
        nativeButton={false}
        render={<Link to={SETTINGS_PATHS["raspberry-pis"]} />}
      >
        <IconSettings />
      </Button>
    </li>
  );
}

export function OfflineSorterList({ devices, linkedPis }: OfflineSorterListProps) {
  const { t } = useTranslation("scanner");
  const recentSorters = useRecentSorters();
  const { activeOrg } = useOrg();
  const { billing } = useBilling();
  const fleetOptions = fleetQueryOptions(activeOrg?.id);
  const { data: fleet } = useQuery({
    ...fleetOptions,
    enabled: fleetOptions.enabled && billing?.fleetHealth === true,
  });
  const healthOf = (deviceGuid: string | null) =>
    fleet?.devices.find((device) => device.guid === deviceGuid) ?? null;
  if (devices.length === 0 && linkedPis.length === 0) return null;

  return (
    <section aria-labelledby="offline-sorters-heading" className="flex flex-col gap-2">
      <h2 id="offline-sorters-heading" className="font-heading text-sm font-semibold">
        {t("stations.overview.offlineHeading", { count: devices.length + linkedPis.length })}
      </h2>
      <ul className="divide-y divide-border rounded-card border bg-card">
        {linkedPis.map((entry) => (
          <OfflinePiRow key={entry.host.guid} host={entry.host} health={healthOf(entry.host.sorterDeviceGuid)} />
        ))}
        {devices.map((device) => (
          <OfflineDeviceRow
            key={device.guid}
            device={device}
            recentSorter={recentSorters.find((sorter) => sorter.deviceGuid === device.guid) ?? null}
            health={healthOf(device.guid)}
          />
        ))}
      </ul>
    </section>
  );
}
