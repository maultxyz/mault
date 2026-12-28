import { downloadBlob } from "@/lib/download";
import {
  exportFilename,
  SCAN_PILE_EXPORT_PATH,
  UNMATCHED_EXPORT_CARDS_FILENAME_SLUG,
  unmatchedExportCardsCsv,
  type CardExportFile,
  type CollectionCsvExportRequest,
  type ExportAdapter,
  type Result,
  type ScanPileCsvExportRequest,
  type ScanPileExportFile,
  type StorageLocationCsvExportRequest,
  type UnmatchedExportCard,
} from "@magic-vault/shared";
import { apiPost, apiPostBlob } from "@/lib/api/client";

export {
  allExportAdapters,
  supportsGame,
  type ExportAdapter,
} from "@magic-vault/shared";

function csvBlob(csv: string): Blob {
  return new Blob([csv], { type: "text/csv;charset=utf-8" });
}

function exportSlug(exportName: string): string {
  return exportName.replace(/\s+/g, "-").toLowerCase();
}

async function downloadCardCsv(
  path: string,
  adapter: ExportAdapter,
  exportName: string,
  request: Omit<StorageLocationCsvExportRequest, "format">,
): Promise<UnmatchedExportCard[]> {
  const filename = exportFilename(adapter, exportSlug(exportName));
  const body = { ...request, format: adapter.key };
  if (!request.includesUnmatchedCards) {
    downloadBlob(await apiPostBlob(path, body), filename);
    return [];
  }
  const result = await apiPost<Result<CardExportFile>>(path, body);
  if (!result.success || !result.data) throw new Error(result.message ?? "Export failed");
  downloadBlob(csvBlob(result.data.csv), filename);
  return result.data.unmatchedCards;
}

export async function downloadCollectionCsv(
  collectionGuid: string,
  adapter: ExportAdapter,
  exportName: string,
  request: Omit<CollectionCsvExportRequest, "format">,
): Promise<UnmatchedExportCard[]> {
  return downloadCardCsv(`/api/collections/${collectionGuid}/cards/csv-export`, adapter, exportName, request);
}

export async function downloadStorageLocationCsv(
  locationGuid: string,
  adapter: ExportAdapter,
  exportName: string,
  request: Omit<StorageLocationCsvExportRequest, "format">,
): Promise<UnmatchedExportCard[]> {
  return downloadCardCsv(`/api/storage-locations/${locationGuid}/cards/csv-export`, adapter, exportName, request);
}

export async function downloadScanPileCsv(
  adapter: ExportAdapter,
  exportName: string,
  request: Omit<ScanPileCsvExportRequest, "format">,
): Promise<ScanPileExportFile> {
  const result = await apiPost<Result<ScanPileExportFile>>(`/api/cards${SCAN_PILE_EXPORT_PATH}`, {
    ...request,
    format: adapter.key,
  });
  if (!result.success || !result.data) throw new Error(result.message ?? "Export failed");
  downloadBlob(csvBlob(result.data.csv), exportFilename(adapter, exportSlug(exportName)));
  return result.data;
}

export function downloadUnmatchedExportCards(cards: UnmatchedExportCard[], exportName: string): void {
  downloadBlob(
    csvBlob(unmatchedExportCardsCsv(cards)),
    exportFilename({ filenameSlug: UNMATCHED_EXPORT_CARDS_FILENAME_SLUG }, exportSlug(exportName)),
  );
}
