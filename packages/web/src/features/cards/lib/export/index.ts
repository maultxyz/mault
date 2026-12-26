import { downloadBlob } from "@/lib/download";
import {
  CARDS_WITHOUT_TCGPLAYER_ID_FILENAME_SLUG,
  cardsWithoutTcgplayerIdCsv,
  exportFilename,
  type CardWithoutTcgplayerId,
  type CollectionCsvExportRequest,
  type ExportAdapter,
  type StorageLocationCsvExportRequest,
} from "@magic-vault/shared";
import { apiPostBlob } from "@/lib/api/client";

export {
  allExportAdapters,
  supportsGame,
  type ExportAdapter,
} from "@magic-vault/shared";

function exportSlug(exportName: string): string {
  return exportName.replace(/\s+/g, "-").toLowerCase();
}

export async function downloadCollectionCsv(
  collectionGuid: string,
  adapter: ExportAdapter,
  exportName: string,
  request: Omit<CollectionCsvExportRequest, "format">,
): Promise<Blob> {
  const csv = await apiPostBlob(`/api/collections/${collectionGuid}/cards/csv-export`, {
    ...request,
    format: adapter.key,
  });
  downloadBlob(csv, exportFilename(adapter, exportSlug(exportName)));
  return csv;
}

export async function downloadStorageLocationCsv(
  locationGuid: string,
  adapter: ExportAdapter,
  exportName: string,
  request: Omit<StorageLocationCsvExportRequest, "format">,
): Promise<Blob> {
  const csv = await apiPostBlob(`/api/storage-locations/${locationGuid}/cards/csv-export`, {
    ...request,
    format: adapter.key,
  });
  downloadBlob(csv, exportFilename(adapter, exportSlug(exportName)));
  return csv;
}

export function downloadCardsWithoutTcgplayerId(
  cards: CardWithoutTcgplayerId[],
  exportName: string,
): void {
  downloadBlob(
    new Blob([cardsWithoutTcgplayerIdCsv(cards)], { type: "text/csv;charset=utf-8" }),
    exportFilename(
      { filenameSlug: CARDS_WITHOUT_TCGPLAYER_ID_FILENAME_SLUG },
      exportSlug(exportName),
    ),
  );
}
