import type { CardExportFile, Result, StorageLocationCsvExportRequest } from "@magic-vault/shared";
import { apiPost, apiPostText, unwrap } from "@/lib/api/client";

export async function downloadCardCsv(path: string, request: StorageLocationCsvExportRequest): Promise<CardExportFile> {
  if (request.includesUnmatchedCards) return unwrap(apiPost<Result<CardExportFile>>(path, request));
  return { csv: await apiPostText(path, request), unmatchedCards: [] };
}
