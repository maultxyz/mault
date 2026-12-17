import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useRecentSorters } from "@/features/scanner/api/use-recent-sorters";
import { useStations } from "@/features/scanner/api/use-stations";
import { ConnectSorterMenuItems } from "@/features/scanner/components/connect-sorter-menu-items";
import { usePiHostState } from "@/hooks/use-pi-host";
import type { ConnectSorterButtonsProps } from "@/lib/interfaces/scanner";
import { IconBluetooth, IconChevronDown, IconUsb } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function ConnectSorterButtons({
  onConnectUsb,
  onConnectBluetooth,
  onConnectCloud,
  offersOtherConnections,
}: ConnectSorterButtonsProps) {
  const { t } = useTranslation("scanner");
  const isConnectFlowEnabled = useFeatureFlag("sorterConnectFlow");
  const { piHost } = usePiHostState();
  const recentSorters = useRecentSorters();
  const { isDeviceConnected } = useStations();
  const lastSorter =
    isConnectFlowEnabled && !piHost
      ? recentSorters.find(
          (sorter) =>
            !isDeviceConnected(sorter.deviceGuid) &&
            (sorter.transport === "usb" ? sorter.canReconnectOverUsb : !!sorter.bluetoothDevice),
        )
      : undefined;
  const otherConnections = (
    <ConnectSorterMenuItems
      onConnectUsb={onConnectUsb}
      onConnectBluetooth={onConnectBluetooth}
      onConnectCloud={onConnectCloud}
    />
  );

  if (lastSorter) {
    const overUsb = lastSorter.transport === "usb";
    return (
      <ButtonGroup>
        <Button
          onClick={() =>
            overUsb
              ? onConnectUsb(lastSorter.deviceGuid)
              : onConnectBluetooth(lastSorter.bluetoothDevice ?? undefined)
          }
        >
          {overUsb ? <IconUsb /> : <IconBluetooth />}
          {t("stations.connectLast", { name: lastSorter.name })}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button size="icon" aria-label={t("stations.otherConnections")} title={t("stations.otherConnections")} />
            }
          >
            <IconChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">{otherConnections}</DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
    );
  }

  if (offersOtherConnections) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button />}>{t("connect")}</DropdownMenuTrigger>
        <DropdownMenuContent align="end">{otherConnections}</DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return <Button onClick={() => onConnectUsb()}>{t("connect")}</Button>;
}
