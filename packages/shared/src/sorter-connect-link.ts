import {
  SORTER_BLE_MANUFACTURER_COMPANY_ID,
  SORTER_CONNECT_LINK_PREFIX,
  SORTER_HARDWARE_ID_LENGTH,
} from "./constants/firmware.constant";

const HARDWARE_ID_PATTERN = new RegExp(`^[0-9A-F]{${SORTER_HARDWARE_ID_LENGTH}}$`);

export function parseSorterHardwareId(text: string): string | null {
  const hardwareId = text.trim().toUpperCase();
  return HARDWARE_ID_PATTERN.test(hardwareId) ? hardwareId : null;
}

export function parseSorterConnectLink(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed.toLowerCase().startsWith(SORTER_CONNECT_LINK_PREFIX)) return null;
  return parseSorterHardwareId(trimmed.slice(SORTER_CONNECT_LINK_PREFIX.length));
}

export function sorterHardwareIdFromManufacturerData(bytes: Uint8Array): string | null {
  if (bytes.length !== 2 + SORTER_HARDWARE_ID_LENGTH) return null;
  const companyId = bytes[0] | (bytes[1] << 8);
  if (companyId !== SORTER_BLE_MANUFACTURER_COMPANY_ID) return null;
  return parseSorterHardwareId(String.fromCharCode(...bytes.subarray(2)));
}
