export const FIRMWARE_GITHUB_RELEASES_URL =
  "https://api.github.com/repos/maultxyz/mault/releases?per_page=100";
export const FIRMWARE_RELEASE_TAG_PREFIX = "firmware-v";
export const ESP32_FIRMWARE_ASSET_NAME = "esp32-latest.bin";
export const FIRMWARE_SKETCH_PATH = "firmware/main/main.ino";
export const FIRMWARE_SKETCH_VERSION_PATTERN = /#define FIRMWARE_VERSION "([^"]+)"/;
export const PI_CONTROLLER_FIRMWARE_PATH = "scripts/pi/controller/core.py";
export const ESP32_FIRMWARE_BINARY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const ESP32_FIRMWARE_BINARY_CACHE_MAX_ENTRIES = 4;
export const ESP32_FIRMWARE_BINARY_MAX_BYTES = 16 * 1024 * 1024;
export const ESP32_FIRMWARE_BINARY_CACHE_MAX_TOTAL_BYTES = 4 * ESP32_FIRMWARE_BINARY_MAX_BYTES;
export const ESP32_FIRMWARE_DOWNLOAD_TIMEOUT_MS = 60_000;
export const PI_CONTROLLER_VERSION_PATTERN = /^VERSION = "(pi-[^"]+)"/m;
