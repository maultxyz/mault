import "../src/lib/console-timestamps";
import { sql } from "drizzle-orm";
import { FOIL_LIGHTING_FOIL_THRESHOLD, FOIL_LIGHTING_PLAIN_THRESHOLD, FOIL_LIGHTING_VERSION } from "@magic-vault/shared";
import { db, pool } from "../src/db";
import {
  FOIL_LIGHTING_CALIBRATION_DEFAULT_DAYS,
  FOIL_LIGHTING_CALIBRATION_MAX_SCANS,
  FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH,
} from "../src/lib/constants/foil-lighting-calibration";
import { foilLightingCalibrationReport } from "../src/lib/foil-lighting-calibration";
import type { FoilLightingScoreSpread } from "../src/lib/interfaces/foil-lighting-calibration";

function argumentAfter(flag: string): string | undefined {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function spreadText(spread: FoilLightingScoreSpread): string {
  if (!spread.count) return "none";
  return `${spread.count} (lowest ${spread.low!.toFixed(3)}, median ${spread.median!.toFixed(3)}, highest ${spread.high!.toFixed(3)})`;
}

async function reportFoilLightingCalibration(): Promise<void> {
  const orgId = argumentAfter("--org");
  const days = Number(argumentAfter("--days") ?? FOIL_LIGHTING_CALIBRATION_DEFAULT_DAYS);
  if (!orgId || !Number.isFinite(days) || days <= 0) {
    console.log("Usage: pnpm --filter @magic-vault/server foil-lighting-calibration --org <org id> [--days 30]");
    process.exitCode = 1;
    return;
  }
  const result = await db.execute<{
    device_name: string | null;
    marker: string | null;
    is_reviewed_or_corrected: boolean;
    is_foil: boolean;
    foil_score: number;
  }>(sql`
    SELECT d.name AS device_name,
      cc.diagnostics -> 'printedFoilMarker' ->> 'marker' AS marker,
      (cc.is_reviewed OR cc.is_corrected) AS is_reviewed_or_corrected,
      cc.is_foil,
      (cc.diagnostics -> 'foilLighting' ->> 'foilScore')::float8 AS foil_score
    FROM collection_cards cc
    LEFT JOIN devices d ON d.id = cc.scanned_by_device_id
    WHERE cc.org_id = ${orgId}
      AND cc.created_at > now() - make_interval(days => ${days})
      AND cc.diagnostics -> 'foilLighting' ->> 'version' = ${String(FOIL_LIGHTING_VERSION)}
      AND cc.diagnostics -> 'foilLighting' ? 'foilScore'
    ORDER BY cc.created_at DESC
    LIMIT ${FOIL_LIGHTING_CALIBRATION_MAX_SCANS}
  `);
  const reports = foilLightingCalibrationReport(
    result.rows.map((row) => ({
      deviceName: row.device_name,
      printedFoilMarker: row.marker,
      isReviewedOrCorrected: row.is_reviewed_or_corrected,
      isFoil: row.is_foil,
      foilScore: Number(row.foil_score),
    })),
  );
  console.log(`[foil-lighting-calibration] ${result.rows.length} measured scans from the last ${days} days, check version ${FOIL_LIGHTING_VERSION}.`);
  console.log(`[foil-lighting-calibration] Current thresholds: foil at ${FOIL_LIGHTING_FOIL_THRESHOLD} or more, plain below ${FOIL_LIGHTING_PLAIN_THRESHOLD}.`);
  for (const report of reports) {
    console.log(`\n${report.deviceName}`);
    console.log(`  Known foils:       ${spreadText(report.foils)}`);
    console.log(`  Known plain cards: ${spreadText(report.plainCards)}`);
    console.log(`  Unlabelled:        ${report.unlabelled}`);
    console.log(`  Current threshold misses ${report.foilsMissedByCurrentThreshold} known foils and marks ${report.plainCardsMarkedFoilByCurrentThreshold} known plain cards as foil.`);
    console.log(
      report.suggestedFoilThreshold === null
        ? `  Too few labels to suggest thresholds (needs ${FOIL_LIGHTING_CALIBRATION_MIN_LABELS_PER_FINISH} of each finish).`
        : `  Suggested: foil at ${report.suggestedFoilThreshold} or more, plain below ${report.suggestedPlainThreshold!.toFixed(3)}.`,
    );
  }
}

reportFoilLightingCalibration()
  .catch((error) => {
    console.error("[foil-lighting-calibration] failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
