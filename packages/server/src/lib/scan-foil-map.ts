import type { MatchedScanDiagnostics } from "@magic-vault/shared";
import { SCAN_FOIL_MAP_DATA_URL_PREFIX } from "./constants/scan-save-limits";
import type { StoredScanImage, StoredScanImageRow } from "./interfaces/scan-images";
import { foilMapKeyOf, resolveScanImageUrl } from "./scan-images";

function foilMapFields(diagnostics: MatchedScanDiagnostics | null | undefined) {
  return diagnostics?.foilDetection?.colorShiftMeasurement;
}

export function foilMapDataUrl(
  diagnostics: MatchedScanDiagnostics | null | undefined,
): string | null {
  const url = foilMapFields(diagnostics)?.mapImageUrl;
  return typeof url === "string" && url.startsWith(SCAN_FOIL_MAP_DATA_URL_PREFIX)
    ? url
    : null;
}

export function withStoredFoilMap(
  diagnostics: MatchedScanDiagnostics | null | undefined,
  photo: StoredScanImage,
  foilMap: StoredScanImage,
): MatchedScanDiagnostics | null | undefined {
  const measurement = foilMapFields(diagnostics);
  if (!diagnostics?.foilDetection || !measurement) return diagnostics;
  const {
    mapImageUrl: _mapImageUrl,
    hasStoredMapImage: _hasStoredMapImage,
    ...measurementWithoutMap
  } = measurement;
  const keepsMapInRow = !!photo.dataUrl && !!foilMap.dataUrl;
  return {
    ...diagnostics,
    foilDetection: {
      ...diagnostics.foilDetection,
      colorShiftMeasurement: {
        ...measurementWithoutMap,
        ...(photo.key && foilMap.key && { hasStoredMapImage: true }),
        ...(keepsMapInRow && { mapImageUrl: foilMap.dataUrl! }),
      },
    },
  };
}

export async function resolveFoilMapImageUrl(
  row: StoredScanImageRow & { diagnostics: unknown },
): Promise<string | undefined> {
  const diagnostics = row.diagnostics as MatchedScanDiagnostics | null;
  if (foilMapFields(diagnostics)?.hasStoredMapImage && row.capturedImageKey) {
    return resolveScanImageUrl({
      capturedImageKey: foilMapKeyOf(row.capturedImageKey),
      capturedImageDataUrl: null,
    });
  }
  return row.capturedImageDataUrl
    ? (foilMapDataUrl(diagnostics) ?? undefined)
    : undefined;
}
