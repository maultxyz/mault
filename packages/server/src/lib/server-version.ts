import pkg from "../../package.json";
import { getShortLinkBaseUrl, getShortLinkBaseUrls } from "./constants/urls";
import { getLatestFirmwareVersion } from "./firmware-releases";
import { isPiHost, isPiSorter } from "./pi-host";
import { sorterMaxModules } from "./sorter-modules";

export function serverVersionInfo(billingEnabled: boolean) {
  return {
    version: pkg.version,
    piHost: isPiHost(),
    latestFirmwareVersion: getLatestFirmwareVersion(),
    piSorter: isPiSorter(),
    piController: isPiSorter(),
    shortLinkBaseUrl: getShortLinkBaseUrl(),
    shortLinkBaseUrls: getShortLinkBaseUrls(),
    billingEnabled,
    maxSorterModules: sorterMaxModules(),
  };
}
