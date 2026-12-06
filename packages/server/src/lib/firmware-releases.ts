import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createByteBoundedCache } from "./byte-bounded-cache";
import { createCachedValue } from "./cached-value";
import { CARD_API_USER_AGENT } from "./constants/card-search";
import {
  ESP32_FIRMWARE_ASSET_NAME,
  ESP32_FIRMWARE_BINARY_CACHE_MAX_ENTRIES,
  ESP32_FIRMWARE_BINARY_CACHE_MAX_TOTAL_BYTES,
  ESP32_FIRMWARE_BINARY_CACHE_TTL_MS,
  ESP32_FIRMWARE_BINARY_MAX_BYTES,
  ESP32_FIRMWARE_DOWNLOAD_TIMEOUT_MS,
  FIRMWARE_GITHUB_RELEASES_URL,
  FIRMWARE_RELEASE_TAG_PREFIX,
  FIRMWARE_SKETCH_PATH,
  FIRMWARE_SKETCH_VERSION_PATTERN,
  PI_CONTROLLER_FIRMWARE_PATH,
  PI_CONTROLLER_VERSION_PATTERN,
} from "./constants/firmware-releases";
import type {
  Esp32FirmwareRelease,
  GitHubRelease,
} from "./interfaces/firmware-releases";
import { isPiSorter } from "./pi-host";

function readCheckedOutFirmwareVersion(
  sourcePath = FIRMWARE_SKETCH_PATH,
  versionPattern = FIRMWARE_SKETCH_VERSION_PATTERN,
): string | null {
  let directory = process.cwd();
  while (!existsSync(join(directory, sourcePath))) {
    const parent = dirname(directory);
    if (parent === directory) return null;
    directory = parent;
  }
  const source = readFileSync(join(directory, sourcePath), "utf8");
  return source.match(versionPattern)?.[1] ?? null;
}

let checkedOutFirmwareVersion: string | null | undefined;
let checkedOutPiFirmwareVersion: string | null | undefined;

export function getLatestFirmwareVersion(): string | null {
  if (isPiSorter()) {
    checkedOutPiFirmwareVersion ??= readCheckedOutFirmwareVersion(
      PI_CONTROLLER_FIRMWARE_PATH,
      PI_CONTROLLER_VERSION_PATTERN,
    );
    return checkedOutPiFirmwareVersion;
  }
  checkedOutFirmwareVersion ??= readCheckedOutFirmwareVersion();
  return (
    checkedOutFirmwareVersion ||
    process.env.LATEST_FIRMWARE_VERSION ||
    null
  );
}

export function toEsp32FirmwareReleases(
  releases: GitHubRelease[],
): Esp32FirmwareRelease[] {
  return releases.flatMap((release) => {
    const esp32Asset = release.assets.find(
      (asset) => asset.name === ESP32_FIRMWARE_ASSET_NAME,
    );
    if (
      release.draft ||
      release.prerelease ||
      !release.published_at ||
      !esp32Asset ||
      !release.tag_name.startsWith(FIRMWARE_RELEASE_TAG_PREFIX)
    ) {
      return [];
    }
    return [
      {
        version: release.tag_name.slice(FIRMWARE_RELEASE_TAG_PREFIX.length),
        publishedAt: release.published_at,
        downloadUrl: esp32Asset.browser_download_url,
      },
    ];
  });
}

async function fetchEsp32FirmwareReleases(): Promise<Esp32FirmwareRelease[]> {
  const response = await fetch(FIRMWARE_GITHUB_RELEASES_URL, {
    headers: {
      "User-Agent": CARD_API_USER_AGENT,
      Accept: "application/vnd.github+json",
    },
  });
  if (!response.ok) {
    throw new Error(`GitHub firmware releases request failed (${response.status})`);
  }
  return toEsp32FirmwareReleases((await response.json()) as GitHubRelease[]);
}

export const esp32FirmwareReleasesCache = createCachedValue("firmware.esp32Releases", 
  fetchEsp32FirmwareReleases,
);

const esp32FirmwareBinaryCache = createByteBoundedCache<Buffer<ArrayBuffer> | null>({
  name: "firmware.esp32Binaries",
  ttlMs: ESP32_FIRMWARE_BINARY_CACHE_TTL_MS,
  maxEntries: ESP32_FIRMWARE_BINARY_CACHE_MAX_ENTRIES,
  maxTotalBytes: ESP32_FIRMWARE_BINARY_CACHE_MAX_TOTAL_BYTES,
  maxEntryBytes: ESP32_FIRMWARE_BINARY_MAX_BYTES,
  storedBytesOf: (firmware) => firmware?.byteLength ?? null,
});

async function fetchEsp32Firmware(release: Esp32FirmwareRelease): Promise<Buffer<ArrayBuffer> | null> {
  const response = await fetch(release.downloadUrl, {
    headers: {
      "User-Agent": CARD_API_USER_AGENT,
      Accept: "application/octet-stream",
    },
    signal: AbortSignal.timeout(ESP32_FIRMWARE_DOWNLOAD_TIMEOUT_MS),
  }).catch(() => null);
  if (!response?.ok) return null;
  const firmware = await response.arrayBuffer().catch(() => null);
  return firmware && firmware.byteLength <= ESP32_FIRMWARE_BINARY_MAX_BYTES
    ? Buffer.from(firmware)
    : null;
}

export function downloadEsp32Firmware(
  release: Esp32FirmwareRelease,
): Promise<Buffer<ArrayBuffer> | null> {
  return esp32FirmwareBinaryCache.get(release.version, () =>
    fetchEsp32Firmware(release),
  );
}
