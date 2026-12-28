import { announceQueuedBulkJob } from "@/features/bulk-jobs/lib/queued-bulk-jobs";
import { apiPost } from "@/lib/api/client";
import {
  SCAN_PHOTO_ZIPS_PATH,
  type BulkJobQueued,
  type Result,
  type ScanPhotoZipDownload,
  type ScanPhotoZipRequest,
} from "@magic-vault/shared";

export async function startScanPhotoZip(request: ScanPhotoZipRequest): Promise<void> {
  const result = announceQueuedBulkJob(
    await apiPost<Result<BulkJobQueued>>(SCAN_PHOTO_ZIPS_PATH, request),
  );
  if (!result.success) throw new Error(result.message);
}

export async function prepareScanPhotoZipDownload(jobGuid: string): Promise<ScanPhotoZipDownload> {
  const result = await apiPost<Result<ScanPhotoZipDownload>>(`${SCAN_PHOTO_ZIPS_PATH}/${jobGuid}/download`);
  if (!result.success || !result.data) throw new Error(result.message);
  return result.data;
}
