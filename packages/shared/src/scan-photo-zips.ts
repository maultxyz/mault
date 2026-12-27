import { SCAN_IMAGE_DOWNLOAD_FILE_NAME_FALLBACK } from "./constants/scan-image-download.constant";
import { SCAN_PHOTO_ZIP_NAME_MAX_LENGTH } from "./constants/scan-photo-zips.constant";
import type { BulkJob } from "./interfaces/bulk-jobs.interface";
import type { BillingStatus } from "./interfaces/plans.interface";
import type { ScanPhotoFileNameInput, ScanPhotoZipAccess } from "./interfaces/scan-photo-zips.interface";

function withoutReservedCharacters(value: string): string {
  return value
    .replace(/[\p{Cc}<>:"/\\|?*]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, SCAN_PHOTO_ZIP_NAME_MAX_LENGTH)
    .replace(/[. ]+$/, "");
}

export function scanPhotoZipAccess(billing: BillingStatus | null | undefined): ScanPhotoZipAccess {
  const flags = billing?.featureFlags;
  return {
    isOffered:
      flags?.scanPhotoZips === true && flags.queuedOperations === true && flags.backgroundBulkActions === true,
    isPlanLocked: billing?.scanPhotoZips !== true,
  };
}

export function scanPhotoFileName({
  position,
  cardCount,
  cardName,
  setCode,
  collectorNumber,
  isFoil,
  isBack,
}: ScanPhotoFileNameInput): string {
  const number = String(position).padStart(String(cardCount).length, "0");
  const printing = withoutReservedCharacters([setCode?.toUpperCase(), collectorNumber].filter(Boolean).join(" "));
  const name = withoutReservedCharacters(cardName ?? "") || SCAN_IMAGE_DOWNLOAD_FILE_NAME_FALLBACK;
  return `${[number, name, printing && `(${printing})`, isFoil && "foil", isBack && "back"].filter(Boolean).join(" ")}.jpg`;
}

export function scanPhotoZipFileName(name: string): string {
  const base = withoutReservedCharacters(name);
  return `${base ? `${base} ` : ""}photos.zip`;
}

export function hasScanPhotoZipDownload(job: Pick<BulkJob, "kind" | "hasFailed">): boolean {
  return job.kind === "scanPhotoZip" && !job.hasFailed;
}
