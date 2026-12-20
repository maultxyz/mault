import { runtimeEnv } from "@/lib/runtime-env";

export const REPO_URL = "https://github.com/maultxyz/mault";
export const MODEL_URL = `${REPO_URL}/tree/master/3d%20model`;
export const PRINT_FILES_URL =
  "https://makerworld.com/en/models/3066180-tcg-card-sorting-machine";
export const SCANNER_PLATFORM_PRINT_FILES_URL =
  "https://makerworld.com/en/models/3869894-mault-adf-scanner-platform#profileId-4480129";
export const DISCORD_URL = "https://discord.gg/fYvw5PcvGg";
export const REPORT_ISSUE_URL = `${REPO_URL}/issues/new`;
export const FIRMWARE_RELEASES_URL = `${REPO_URL}/releases`;
export const ESP32_FIRMWARE_URL = "/firmware/esp32-latest.bin";
export const FIRMWARE_RELEASES_API_PATH = "/api/public/firmware-releases";
export const SHOP_URL = "https://shop.mault.xyz/";
export const CUSTOM_PCB_GROUP_BUY_URL = `${SHOP_URL}products/custom-pcb`;
export const CONTACT_EMAIL = "support@mault.xyz";

export const DISCORD_BOT_INSTALL_URL =
  "https://discord.com/oauth2/authorize?client_id=1541929124338208798";
export const REPO_API_URL = "https://api.github.com/repos/maultxyz/mault";

export const LOCAL_API_DOCS_URL = "http://localhost:5174";
export const API_REFERENCE_URL: string | undefined =
  runtimeEnv("VITE_API_DOCS_URL") ||
  (import.meta.env.DEV ? LOCAL_API_DOCS_URL : undefined);
export const PUBLIC_API_DOCS_URL = `${REPO_URL}/blob/master/docs/public-api.md`;
