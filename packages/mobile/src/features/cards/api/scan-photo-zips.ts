import {
  CARDS_MATCHING_RULES_PATH,
  SCAN_PHOTO_ZIPS_PATH,
  type BulkJobQueued,
  type CardsMatchingRules,
  type CardsMatchingRulesRequest,
  type Result,
  type ScanPhotoZipDownload,
  type ScanPhotoZipRequest,
} from "@magic-vault/shared";
import { withQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { apiPost, unwrap } from "@/lib/api/client";

export function startScanPhotoZip(request: ScanPhotoZipRequest): Promise<BulkJobQueued> {
  return unwrap(withQueuedBulkJob(apiPost<Result<BulkJobQueued>>(SCAN_PHOTO_ZIPS_PATH, request)));
}

export function prepareScanPhotoZipDownload(jobGuid: string): Promise<ScanPhotoZipDownload> {
  return unwrap(apiPost<Result<ScanPhotoZipDownload>>(`${SCAN_PHOTO_ZIPS_PATH}/${jobGuid}/download`));
}

export async function findCardsMatchingRules(request: CardsMatchingRulesRequest): Promise<string[]> {
  const { scanIds } = await unwrap(
    apiPost<Result<CardsMatchingRules>>(`/api/collections${CARDS_MATCHING_RULES_PATH}`, request),
  );
  return scanIds;
}
