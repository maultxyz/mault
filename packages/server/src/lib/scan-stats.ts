import {
  cardMatchPercent,
  type ScanMetrics,
  type ScanVectorizeSource,
} from "@magic-vault/shared";
import { and, eq, gt, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "../db";
import { scanStats } from "../db/schema";
import {
  SCAN_OUTCOME_MATCHED,
  SCAN_OUTCOME_UNMATCHED,
} from "./constants/scan-stats";
import { dataSectionIsOn } from "./data-sections";
import type { MatchedScanStatsRecord } from "./interfaces/matched-scan-stats";

function toVectorizeSource(value: unknown): ScanVectorizeSource | null {
  return value === "server" || value === "web" ? value : null;
}

async function record(write: () => Promise<unknown>): Promise<void> {
  if (!dataSectionIsOn("scanStats")) return;
  try {
    await write();
  } catch (err) {
    console.error("[scan-stats] Failed to record scan:", err);
  }
}

export function matchedScanStatsInsert(matchedScan: MatchedScanStatsRecord) {
  return db
    .insert(scanStats)
    .values({
      scanId: matchedScan.scanId,
      orgId: matchedScan.orgId,
      scannedByUserId: matchedScan.scannedByUserId,
      deviceGuid: matchedScan.deviceGuid || null,
      outcome: SCAN_OUTCOME_MATCHED,
      matchPercent: cardMatchPercent(matchedScan.card),
      hasAlternatives: matchedScan.hasAlternatives,
      vectorizedOn: toVectorizeSource(matchedScan.vectorizedOn),
      scannedAt: new Date(matchedScan.scannedAt),
    })
    .onConflictDoNothing();
}

export function recordMatchedScanStats(
  matchedScan: MatchedScanStatsRecord,
): Promise<void> {
  return record(() => matchedScanStatsInsert(matchedScan));
}

export function recordUnmatchedScan(
  orgId: string,
  scanId: string,
  scannedAt: number,
  vectorizedOn: unknown,
  scannedByUserId: string | null,
  deviceGuid: string | null | undefined,
): Promise<void> {
  return record(() =>
    db
      .insert(scanStats)
      .values({
        scanId,
        orgId,
        scannedByUserId,
        deviceGuid: deviceGuid || null,
        outcome: SCAN_OUTCOME_UNMATCHED,
        vectorizedOn: toVectorizeSource(vectorizedOn),
        scannedAt: new Date(scannedAt),
      })
      .onConflictDoNothing(),
  );
}

export function markScanCorrected(scanId: string): Promise<void> {
  return record(() =>
    db
      .update(scanStats)
      .set({ isCorrected: true })
      .where(eq(scanStats.scanId, scanId)),
  );
}

export function setScansCorrected(
  orgId: string,
  scanIds: string[],
  isCorrected: boolean,
): Promise<void> {
  return record(() =>
    db
      .update(scanStats)
      .set({ isCorrected })
      .where(
        and(eq(scanStats.orgId, orgId), inArray(scanStats.scanId, scanIds)),
      ),
  );
}

export async function detachOrgScanStats(orgId: string): Promise<void> {
  await db
    .update(scanStats)
    .set({ orgId: null })
    .where(eq(scanStats.orgId, orgId));
}

export async function getScanVectorizeStats(): Promise<
  Record<ScanVectorizeSource, number>
> {
  const rows = await db
    .select({
      source: scanStats.vectorizedOn,
      count: sql<number>`count(*)::int`,
    })
    .from(scanStats)
    .where(isNotNull(scanStats.vectorizedOn))
    .groupBy(scanStats.vectorizedOn);
  const stats: Record<ScanVectorizeSource, number> = { server: 0, web: 0 };
  for (const row of rows) {
    const source = toVectorizeSource(row.source);
    if (source) stats[source] = row.count;
  }
  return stats;
}

export async function computeScanMetrics(): Promise<ScanMetrics> {
  const [row] = await db
    .select({
      matched: sql<number>`count(*) filter (where ${scanStats.outcome} = ${SCAN_OUTCOME_MATCHED})::int`,
      unidentified: sql<number>`count(*) filter (where ${scanStats.outcome} = ${SCAN_OUTCOME_UNMATCHED})::int`,
      corrected: sql<number>`count(*) filter (where ${scanStats.isCorrected})::int`,
      multipleMatches: sql<number>`count(*) filter (where ${scanStats.hasAlternatives})::int`,
      avgPercent: sql<number | null>`avg(${scanStats.matchPercent})`,
    })
    .from(scanStats);

  const { matched, unidentified, corrected, multipleMatches, avgPercent } = row;
  const totalScanned = matched + unidentified;
  return {
    totalScanned,
    matched,
    unidentified,
    corrected,
    multipleMatches,
    matchRate:
      totalScanned > 0
        ? Math.round((matched / totalScanned) * 1000) / 10
        : null,
    averageMatchPercent:
      avgPercent != null ? Math.round(Number(avgPercent) * 10) / 10 : null,
  };
}

export async function countRecentScans(windowMs: number): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(scanStats)
    .where(gt(scanStats.createdAt, new Date(Date.now() - windowMs)));
  return row?.count ?? 0;
}
