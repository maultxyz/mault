import {
  scanPhotoFileName,
  scanPhotoZipFileName,
  SCAN_IMAGE_SIDES,
  type ScanImageSide,
} from "@magic-vault/shared";
import { and, count, eq, isNotNull, or, sql } from "drizzle-orm";
import { db, type Transaction } from "../db";
import { bulkJobs, collectionCards, collections } from "../db/schema";
import { renderBrandedScanImage, renderUnbrandedScanImage } from "./branded-scan-image";
import {
  SCAN_PHOTO_ZIP_CHUNK_SIZE,
  SCAN_PHOTO_ZIP_RENDER_CONCURRENCY,
} from "./constants/scan-photo-zips";
import type { BulkJobHandler, ScanPhotoZipJobPlan } from "./interfaces/bulk-jobs";
import type { ScanPhotoZipCard } from "./interfaces/scan-photo-zips";
import type { ZipFileInput } from "./interfaces/zip-file";
import { mapWithConcurrency } from "./map-with-concurrency";
import { isObjectMissingError } from "./object-storage";
import { loadScanImageSide } from "./scan-images";
import { completeScanPhotoZip, writeScanPhotoZipPart } from "./scan-photo-zip-files";
import { integerArraySql, uuidArraySql } from "./sql-arrays";

const hasScanPhoto = or(
  isNotNull(collectionCards.capturedImageKey),
  isNotNull(collectionCards.capturedImageDataUrl),
  isNotNull(collectionCards.capturedBackImageKey),
  isNotNull(collectionCards.capturedBackImageDataUrl),
);

export async function loadScanPhotoZipCardIds(
  tx: Transaction,
  orgId: string,
  scanIds: string[],
): Promise<number[]> {
  const rows = await tx
    .select({ id: collectionCards.id, scanId: collectionCards.guid })
    .from(collectionCards)
    .innerJoin(collections, eq(collections.id, collectionCards.collectionId))
    .where(
      and(
        eq(collectionCards.orgId, orgId),
        eq(collections.isDeleted, false),
        sql`${collectionCards.guid} = ANY(${uuidArraySql(scanIds)})`,
        hasScanPhoto,
      ),
    );
  const idByScanId = new Map(rows.map((row) => [row.scanId, row.id]));
  return [...new Set(scanIds)].flatMap((scanId) => idByScanId.get(scanId) ?? []);
}

export async function countUnfinishedScanPhotoZips(tx: Transaction, orgId: string): Promise<number> {
  const [row] = await tx
    .select({ total: count() })
    .from(bulkJobs)
    .where(
      and(eq(bulkJobs.orgId, orgId), eq(bulkJobs.kind, "scanPhotoZip"), eq(bulkJobs.status, "running")),
    );
  return row?.total ?? 0;
}

async function loadZipCards(orgId: string, ids: number[], startIndex: number): Promise<ScanPhotoZipCard[]> {
  const rows = await db
    .select({
      id: collectionCards.id,
      cardName: collectionCards.cardName,
      setCode: collectionCards.cardSet,
      collectorNumber: collectionCards.cardCollectorNumber,
      isFoil: collectionCards.isFoil,
      scannedAt: collectionCards.scannedAt,
      capturedImageDataUrl: collectionCards.capturedImageDataUrl,
      capturedImageKey: collectionCards.capturedImageKey,
      capturedBackImageDataUrl: collectionCards.capturedBackImageDataUrl,
      capturedBackImageKey: collectionCards.capturedBackImageKey,
    })
    .from(collectionCards)
    .where(and(eq(collectionCards.orgId, orgId), sql`${collectionCards.id} = ANY(${integerArraySql(ids)})`));
  const rowById = new Map(rows.map((row) => [row.id, row]));
  return ids.flatMap((id, index) => {
    const row = rowById.get(id);
    return row ? [{ ...row, position: startIndex + index + 1 }] : [];
  });
}

async function renderPhoto(
  card: ScanPhotoZipCard,
  side: ScanImageSide,
  watermarksPhotos: boolean,
): Promise<Buffer | null> {
  const photo = await loadScanImageSide(card, side).catch((error: unknown) => {
    if (isObjectMissingError(error)) return null;
    throw error;
  });
  if (!photo) return null;
  const render = watermarksPhotos ? renderBrandedScanImage : renderUnbrandedScanImage;
  return render(photo).catch((error: unknown) => {
    console.warn("[scan-photo-zips] skipped a photo that can't be read:", error);
    return null;
  });
}

async function zipFilesOf(
  card: ScanPhotoZipCard,
  cardCount: number,
  watermarksPhotos: boolean,
): Promise<ZipFileInput[]> {
  const files: ZipFileInput[] = [];
  for (const side of SCAN_IMAGE_SIDES) {
    const body = await renderPhoto(card, side, watermarksPhotos);
    if (!body) continue;
    files.push({
      name: scanPhotoFileName({ ...card, cardCount, isBack: side === "back" }),
      body,
      modifiedAt: card.scannedAt,
    });
  }
  return files;
}

export const scanPhotoZipJobHandler: BulkJobHandler<ScanPhotoZipJobPlan> = {
  chunkSize: SCAN_PHOTO_ZIP_CHUNK_SIZE,
  finishChangesNonCardData: false,
  leavesCardsUnchanged: true,
  async prepareChunk({ job, items, startIndex }) {
    const target = { orgId: job.orgId, guid: job.guid };
    const cards = await loadZipCards(job.orgId, items, startIndex);
    const files = await mapWithConcurrency(cards, SCAN_PHOTO_ZIP_RENDER_CONCURRENCY, (card) =>
      zipFilesOf(card, job.totalCount, job.plan.watermarksPhotos),
    );
    await writeScanPhotoZipPart(target, startIndex, items.length, files.flat());
    if (startIndex + items.length < job.totalCount) return;
    await completeScanPhotoZip(target, {
      fileName: scanPhotoZipFileName(job.subjectName),
      startedByUserId: job.actor.actorUserId,
      totalCount: job.totalCount,
    });
  },
  runChunk: async () => () => {},
  finish: async () => () => {},
};
