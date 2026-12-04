import { PiSorterMenuItems } from "./pi-sorter-menu-items";
import { useSerial } from "@/features/scanner/api/use-serial";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { RecentSorterMenuItems } from "@/features/scanner/components/recent-sorter-menu-items";
import { WifiSorterMenuItems } from "@/features/scanner/components/wifi-sorter-menu-items";
import type { ConnectSorterMenuItemsProps } from "@/lib/interfaces/sorter-wifi";
import {
  isWebBluetoothSupported,
  isWebSerialSupported,
} from "@/lib/web-bluetooth";
import { usePiHostState } from "@/hooks/use-pi-host";
import { usesHostHardware } from "@/lib/host";
import { useTranslation } from "react-i18next";

export function ConnectSorterMenuItems({
  onConnectUsb,
  onConnectBluetooth,
  onConnectCloud,
  disabled,
}: ConnectSorterMenuItemsProps) {
  const { t } = useTranslation("scanner");
  const { piHost, piSorter } = usePiHostState();
  const { connect } = useSerial();
  const piRemote = piHost && usesHostHardware();

  if (piSorter) return <DropdownMenuItem disabled={disabled} onClick={() => void connect()}>{t("serial.piSorterBuiltIn")}</DropdownMenuItem>;

  if (piHost) {
    return <PiSorterMenuItems disabled={disabled} onSelect={(controllerId) => void connect({ controllerId })} />;
  }

  return (
    <>
      {!piRemote && (
        <RecentSorterMenuItems
          disabled={disabled}
          onConnectBluetooth={onConnectBluetooth}
          onConnectUsb={onConnectUsb}
        />
      )}
      <DropdownMenuItem
        disabled={disabled || (!piRemote && !isWebSerialSupported())}
        onClick={() => onConnectUsb()}
      >
        {piRemote
          ? t("scannerMenu.connectPi")
          : isWebSerialSupported()
            ? t("scannerMenu.connectUsb")
            : t("scannerMenu.connectUsbUnsupported")}
      </DropdownMenuItem>
      {!piRemote && isWebBluetoothSupported() && (
        <DropdownMenuItem
          disabled={disabled}
          onClick={() => onConnectBluetooth()}
        >
          {t("scannerMenu.connectBluetooth")}
        </DropdownMenuItem>
      )}
      <WifiSorterMenuItems disabled={disabled} onSelect={onConnectCloud} />
    </>
  );
}
