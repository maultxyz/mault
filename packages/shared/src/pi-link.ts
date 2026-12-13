import {
  PI_LINK_PAIRING_CODE_LENGTH,
  PI_LINK_PAIRING_CODE_PATTERN,
  PI_SETUP_CODE_GROUP_LENGTH,
  PI_SETUP_CODE_PATTERN,
  PI_SETUP_DEFAULT_WIFI_COUNTRY,
  PI_SETUP_DEV_HOSTNAME,
  PI_SETUP_DEV_IMAGE_URL,
  PI_SETUP_IMAGE_URL,
  PI_SETUP_LOCALE_REGION_PATTERN,
} from "./constants/pi-link.constant";
import type { PiHostSummary, PiHostStatusEvent, PiSetupConfigFileInput } from "./interfaces/pi-link.interface";

export function normalizePiPairingCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

export function isPiPairingCode(input: string): boolean {
  return PI_LINK_PAIRING_CODE_PATTERN.test(normalizePiPairingCode(input));
}

export function formatPiPairingCode(code: string): string {
  const half = PI_LINK_PAIRING_CODE_LENGTH / 2;
  return `${code.slice(0, half)}-${code.slice(half)}`;
}

export function normalizePiSetupCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

export function isPiSetupCode(input: string): boolean {
  return PI_SETUP_CODE_PATTERN.test(normalizePiSetupCode(input));
}

export function piSetupImageUrl(appHostname: string): string {
  return appHostname.toLowerCase() === PI_SETUP_DEV_HOSTNAME ? PI_SETUP_DEV_IMAGE_URL : PI_SETUP_IMAGE_URL;
}

export function piSetupWifiCountryForLocale(locale: string): string {
  const region = locale.match(PI_SETUP_LOCALE_REGION_PATTERN)?.[1]?.toUpperCase() ?? maximizedLocaleRegion(locale);
  return region && /^[A-Z]{2}$/.test(region) ? region : PI_SETUP_DEFAULT_WIFI_COUNTRY;
}

function maximizedLocaleRegion(locale: string): string | undefined {
  if (typeof Intl.Locale !== "function") return undefined;
  try {
    return new Intl.Locale(locale).maximize().region;
  } catch {
    return undefined;
  }
}

export function formatPiSetupCode(code: string): string {
  const groups: string[] = [];
  for (let start = 0; start < code.length; start += PI_SETUP_CODE_GROUP_LENGTH)
    groups.push(code.slice(start, start + PI_SETUP_CODE_GROUP_LENGTH));
  return groups.join("-");
}

export function isUnknownPiHostStatusEvent(
  hosts: Pick<PiHostSummary, "guid">[],
  event: Pick<PiHostStatusEvent, "hostGuid">,
): boolean {
  return !hosts.some((host) => host.guid === event.hostGuid);
}

export function piHostsAddedSince(
  hosts: Pick<PiHostSummary, "guid">[],
  knownHostGuids: ReadonlySet<string>,
): string[] {
  return hosts.filter((host) => !knownHostGuids.has(host.guid)).map((host) => host.guid);
}

export function buildPiSetupConfigFile(input: PiSetupConfigFileInput): string {
  const hasWifi = !!input.wifiName;
  return [
    "# Mault board settings, made for you by Mault. Copy this file onto the SD",
    "# card's \"bootfs\" drive, replacing the file that is already there, then",
    "# start the board. It joins your network and links itself to your Mault",
    "# account. Passwords and the setup code are erased once they've been applied,",
    "# and the Status line below shows the result.",
    "#",
    "# Status: not applied yet",
    "",
    "hosting=mault.xyz",
    `setup_code=${formatPiSetupCode(input.setupCode)}`,
    "",
    "# Optional login for terminal access, with administrator (sudo) rights.",
    "username=",
    "password=",
    "ssh=no",
    "",
    "# Wi-Fi (WPA). Leave blank for Ethernet.",
    `wifi_name=${hasWifi ? input.wifiName : ""}`,
    `wifi_password=${hasWifi ? input.wifiPassword : ""}`,
    `wifi_country=${input.wifiCountry}`,
    "",
  ].join("\n");
}
