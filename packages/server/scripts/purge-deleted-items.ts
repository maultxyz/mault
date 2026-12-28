import "../src/lib/console-timestamps";
import { pool } from "../src/db";
import { DELETED_ITEM_RETENTION_DAYS } from "../src/lib/constants/deleted-items-purge";
import { purgeExpiredDeletedItems } from "../src/lib/deleted-items-purge";
import { removeExpiredScanPhotoZips } from "../src/lib/scan-photo-zip-files";

const onlyCountsWithoutDeleting = process.argv.includes("--dry-run");

purgeExpiredDeletedItems({
  retentionDays: DELETED_ITEM_RETENTION_DAYS,
  onlyCountsWithoutDeleting,
})
  .then(async (report) => {
    console.log(
      `[purge-deleted-items] ${onlyCountsWithoutDeleting ? "Would purge" : "Purged"} items deleted more than ${DELETED_ITEM_RETENTION_DAYS} days ago:`,
      report.purged,
    );
    console.log(
      "[purge-deleted-items] Kept because cards still point at them:",
      report.keptBecauseStillReferenced,
    );
    console.log(
      `[purge-deleted-items] Removed ${report.storedObjectsRemoved} stored images and sounds.`,
    );
    if (onlyCountsWithoutDeleting) return;
    const removedZipFileCount = await removeExpiredScanPhotoZips();
    console.log(`[purge-deleted-items] Removed ${removedZipFileCount} files of expired photo ZIPs.`);
  })
  .catch((err) => {
    console.error("[purge-deleted-items] Fatal:", err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
