export const SCAN_PHOTO_ZIP_CHUNK_SIZE = 40;
export const SCAN_PHOTO_ZIP_RENDER_CONCURRENCY = 4;
export const SCAN_PHOTO_ZIP_PART_LIST_READ_CONCURRENCY = 16;
export const SCAN_PHOTO_ZIPS_UNFINISHED_PER_ORG_MAX = 3;
export const SCAN_PHOTO_ZIP_STORAGE_PREFIX = "photo-zips/";
export const SCAN_PHOTO_ZIP_PART_NAME_DIGITS = 8;
export const SCAN_PHOTO_ZIP_MANIFEST_FILE = "manifest.json";
export const SCAN_PHOTO_ZIP_DIRECTORY_FILE = "directory.bin";
export const SCAN_PHOTO_ZIP_TICKET_TTL_MS = 5 * 60_000;
export const SCAN_PHOTO_ZIP_TICKET_QUERY_PARAM = "ticket";
export const SCAN_PHOTO_ZIP_FILE_ROUTE_PATH = "/:guid/file";
export const SCAN_PHOTO_ZIPS_UNAVAILABLE_MESSAGE = "Photo ZIP downloads aren't available for your organization yet.";
export const SCAN_PHOTO_ZIPS_PLAN_LOCKED_MESSAGE =
  "Downloading scan photos as a ZIP is not part of your plan. Higher plans include it.";
export const SCAN_PHOTO_ZIP_NO_PHOTOS_MESSAGE = "None of these cards has a scan photo.";
export const SCAN_PHOTO_ZIP_TOO_MANY_MESSAGE =
  "Your organization already has photo ZIPs being made. Try again when one is finished.";
export const SCAN_PHOTO_ZIP_EXPIRED_MESSAGE =
  "This ZIP is no longer available. Select the cards and make it again.";
