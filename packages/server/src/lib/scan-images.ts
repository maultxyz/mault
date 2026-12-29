import { OBJECT_STORAGE_ENABLED } from "./constants/object-storage";
import { dataSectionIsOn } from "./data-sections";
import {
  SCAN_CARD_PHOTO_KEY_PATTERN,
  SCAN_FOIL_MAP_KEY_SUFFIX,
  SCAN_IMAGE_CONTENT_TYPE_PATTERN,
  SCAN_IMAGE_MAX_BYTES,
  SCAN_IMAGE_TEXT_MAX_LENGTH,
} from "./constants/scan-save-limits";
import type {
  ScanImageKind,
  ScanImageSide,
  ScanImageTarget,
  StoredScanImage,
  StoredBackScanImageRow,
  StoredScanImageRow,
} from "./interfaces/scan-images";
import {
  deleteObjectPrefix,
  deleteObjects,
  getObject,
  orgObjectPrefix,
  parseDataUrl,
  presignObjectUrl,
  putObject,
} from "./object-storage";

export function orgScanImagePrefix(orgId: string): string {
  return orgObjectPrefix(orgId);
}

export function collectionScanImagePrefix(
  orgId: string,
  collectionGuid: string,
  kind?: ScanImageKind,
): string {
  const base = `${orgObjectPrefix(orgId)}collections/${collectionGuid}/`;
  return kind ? `${base}${kind}/` : base;
}

function scanImageKey({
  orgId,
  collectionGuid,
  scanId,
  kind,
  side = "front",
}: ScanImageTarget): string {
  const base = `${collectionScanImagePrefix(orgId, collectionGuid, kind)}${scanId}`;
  if (side === "foilMap") return `${base}${SCAN_FOIL_MAP_KEY_SUFFIX}`;
  return `${base}${side === "back" ? "-back" : ""}.jpg`;
}

export function foilMapKeyOf(photoKey: string): string | null {
  return SCAN_CARD_PHOTO_KEY_PATTERN.test(photoKey)
    ? photoKey.replace(SCAN_CARD_PHOTO_KEY_PATTERN, `$1${SCAN_FOIL_MAP_KEY_SUFFIX}`)
    : null;
}

export function foilMapKeysOf(photoKeys: (string | null)[]): string[] {
  return photoKeys.flatMap((key) => (key && foilMapKeyOf(key)) || []);
}

export async function storeScanImage(
  target: ScanImageTarget,
  dataUrl: string | null | undefined,
): Promise<StoredScanImage> {
  const noImage: StoredScanImage = { key: null, dataUrl: null };
  if (!dataUrl || !dataSectionIsOn("scanPhotos")) return noImage;
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return dataUrl.length <= SCAN_IMAGE_TEXT_MAX_LENGTH ? { key: null, dataUrl } : noImage;
  if (
    !SCAN_IMAGE_CONTENT_TYPE_PATTERN.test(parsed.contentType) ||
    parsed.body.length > SCAN_IMAGE_MAX_BYTES
  ) {
    return noImage;
  }
  if (!OBJECT_STORAGE_ENABLED) return { key: null, dataUrl };

  const key = scanImageKey(target);
  try {
    await putObject(key, parsed.body, parsed.contentType);
    return { key, dataUrl: null };
  } catch (err) {
    console.error("[scan-images] upload failed, keeping it in Postgres:", err);
    return { key: null, dataUrl };
  }
}

export async function resolveScanImageUrl(
  row: StoredScanImageRow,
): Promise<string | undefined> {
  if (row.capturedImageKey && OBJECT_STORAGE_ENABLED) {
    return presignObjectUrl(row.capturedImageKey);
  }
  return row.capturedImageDataUrl ?? undefined;
}

export async function resolveBackScanImageUrl(
  row: StoredBackScanImageRow,
): Promise<string | undefined> {
  return resolveScanImageUrl({
    capturedImageKey: row.capturedBackImageKey,
    capturedImageDataUrl: row.capturedBackImageDataUrl,
  });
}

export async function loadScanImage(
  row: StoredScanImageRow,
): Promise<Buffer | null> {
  if (row.capturedImageKey && OBJECT_STORAGE_ENABLED) {
    return getObject(row.capturedImageKey);
  }
  return row.capturedImageDataUrl
    ? (parseDataUrl(row.capturedImageDataUrl)?.body ?? null)
    : null;
}

export function loadScanImageSide(
  row: StoredScanImageRow & StoredBackScanImageRow,
  side: ScanImageSide,
): Promise<Buffer | null> {
  return loadScanImage(
    side === "back"
      ? {
          capturedImageKey: row.capturedBackImageKey,
          capturedImageDataUrl: row.capturedBackImageDataUrl,
        }
      : row,
  );
}

export function deleteScanImages(keys: (string | null)[]): void {
  deleteObjects([...keys, ...foilMapKeysOf(keys)]);
}

export function deleteScanImagePrefix(prefix: string): void {
  deleteObjectPrefix(prefix);
}
