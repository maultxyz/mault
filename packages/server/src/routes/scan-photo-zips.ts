import { Readable } from "node:stream";
import {
  SCAN_PHOTO_ZIP_CONTENT_TYPE,
  SCAN_PHOTO_ZIPS_FLAG,
  scanPhotoZipRequestSchema,
  type BulkJobQueued,
  type ScanPhotoZipDownload,
} from "@magic-vault/shared";
import { Hono } from "hono";
import { randomUUID } from "node:crypto";
import { auditedQuery } from "../lib/audit/audited-query";
import { BulkJobStarter, runsQueuedOperations } from "../lib/bulk-jobs/queue";
import {
  SCAN_PHOTO_ZIP_EXPIRED_MESSAGE,
  SCAN_PHOTO_ZIP_FILE_ROUTE_PATH,
  SCAN_PHOTO_ZIP_NO_PHOTOS_MESSAGE,
  SCAN_PHOTO_ZIP_TICKET_QUERY_PARAM,
  SCAN_PHOTO_ZIP_TOO_MANY_MESSAGE,
  SCAN_PHOTO_ZIPS_PLAN_LOCKED_MESSAGE,
  SCAN_PHOTO_ZIPS_UNAVAILABLE_MESSAGE,
  SCAN_PHOTO_ZIPS_UNFINISHED_PER_ORG_MAX,
} from "../lib/constants/scan-photo-zips";
import { UUID_PATTERN } from "../lib/constants/validation";
import { isFeatureEnabled } from "../lib/feature-flags";
import { orgHasFeature } from "../lib/plan-config";
import { watermarksScanImageDownloads } from "../lib/scan-image-watermark";
import {
  createScanPhotoZipDownloadPath,
  findScanPhotoZipFor,
  openScanPhotoZip,
  removeExpiredScanPhotoZips,
  scanPhotoZipTargetForTicket,
} from "../lib/scan-photo-zip-files";
import { countUnfinishedScanPhotoZips, loadScanPhotoZipCardIds } from "../lib/scan-photo-zips";
import {
  isPlatformStaff,
  markRequestAsReadOnly,
  requireAuth,
  requireOrg,
  type AppEnv,
} from "../middleware/auth";

export const scanPhotoZipsRouter = new Hono<AppEnv>()
  .post("/", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const input = scanPhotoZipRequestSchema.safeParse(await c.req.json().catch(() => null));
    if (!input.success) return c.json({ success: false, message: "Invalid request." }, 400);
    const orgId = c.get("orgId");
    const isStaff = await isPlatformStaff(c.get("userId"));
    const isEnabled =
      isFeatureEnabled(SCAN_PHOTO_ZIPS_FLAG, { orgId, isStaff }) && (await runsQueuedOperations(c, true));
    if (!isEnabled) return c.json({ success: false, message: SCAN_PHOTO_ZIPS_UNAVAILABLE_MESSAGE });
    const jobs = new BulkJobStarter();
    const result = await auditedQuery(c, async (tx) => {
      if (!(await orgHasFeature(tx, orgId, "scanPhotoZips"))) {
        return { success: false, message: SCAN_PHOTO_ZIPS_PLAN_LOCKED_MESSAGE, upgradeRequired: true };
      }
      if ((await countUnfinishedScanPhotoZips(tx, orgId)) >= SCAN_PHOTO_ZIPS_UNFINISHED_PER_ORG_MAX) {
        return { success: false, message: SCAN_PHOTO_ZIP_TOO_MANY_MESSAGE };
      }
      const items = await loadScanPhotoZipCardIds(tx, orgId, input.data.scanIds);
      if (items.length === 0) return { success: false, message: SCAN_PHOTO_ZIP_NO_PHOTOS_MESSAGE };
      const queuedJob = await jobs.queue(tx, c, {
        subjectGuid: randomUUID(),
        subjectName: input.data.name,
        plan: {
          kind: "scanPhotoZip",
          watermarksPhotos: await watermarksScanImageDownloads(tx, orgId, isStaff),
          items,
        },
      });
      const data: BulkJobQueued = { queuedJob };
      return { success: true, data };
    });
    jobs.startAfterCommit();
    if (result.success) {
      removeExpiredScanPhotoZips().catch((error: unknown) =>
        console.error("[scan-photo-zips] cleanup of expired ZIPs failed:", error),
      );
    }
    return c.json(result);
  })
  .post("/:guid/download", requireAuth, requireOrg, markRequestAsReadOnly, async (c) => {
    const target = { orgId: c.get("orgId"), guid: c.req.param("guid") };
    const zip = UUID_PATTERN.test(target.guid) ? await findScanPhotoZipFor(target, c.get("userId")) : null;
    if (!zip) return c.json({ success: false, message: SCAN_PHOTO_ZIP_EXPIRED_MESSAGE });
    const data: ScanPhotoZipDownload = {
      path: createScanPhotoZipDownloadPath(target),
      fileName: zip.fileName,
    };
    return c.json({ success: true, data });
  })
  .get(SCAN_PHOTO_ZIP_FILE_ROUTE_PATH, async (c) => {
    const target = scanPhotoZipTargetForTicket(c.req.param("guid"), c.req.query(SCAN_PHOTO_ZIP_TICKET_QUERY_PARAM));
    const zip = target ? await openScanPhotoZip(target) : null;
    if (!zip) return c.json({ success: false, message: SCAN_PHOTO_ZIP_EXPIRED_MESSAGE }, 404);
    const asciiFileName = zip.fileName.replace(/[^\w. -]/g, "_");
    return c.body(Readable.toWeb(Readable.from(zip.body)) as ReadableStream<Uint8Array>, 200, {
      "Content-Type": SCAN_PHOTO_ZIP_CONTENT_TYPE,
      "Content-Length": String(zip.byteLength),
      "Content-Disposition": `attachment; filename="${asciiFileName}"; filename*=UTF-8''${encodeURIComponent(zip.fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Accel-Buffering": "no",
    });
  });
