import { MANAPOOL_CONNECT_RESULTS } from "./constants/manapool.constant";
import type {
  ManapoolConnectResult,
  ManapoolOrderImportResult,
  ManapoolUploadResult,
  ManapoolUploadSummary,
} from "./interfaces/manapool.interface";

export function manapoolUploadSummary(result: ManapoolUploadResult): ManapoolUploadSummary {
  const uploaded =
    result.uploadedCopyCount > 0
      ? { key: "uploaded", count: result.uploadedCopyCount }
      : { key: "nothingUploaded" };
  const skipped = result.skipped.map(({ reason, count }) => ({ key: `skipped.${reason}`, count }));
  const error = result.errorCode ? [{ key: `errors.${result.errorCode}` }] : [];
  return {
    tone: result.errorCode ? "error" : result.uploadedCopyCount > 0 ? "success" : "neutral",
    notices: [...error, uploaded, ...skipped],
  };
}

export function manapoolOrderImportSummary(result: ManapoolOrderImportResult): ManapoolUploadSummary {
  if (result.errorCode) return { tone: "error", notices: [{ key: `errors.${result.errorCode}` }] };
  return result.importedOrderCount > 0
    ? { tone: "success", notices: [{ key: "importedOrders", count: result.importedOrderCount }] }
    : { tone: "neutral", notices: [{ key: "noNewOrders" }] };
}

export function toManapoolConnectResult(value: string | null | undefined): ManapoolConnectResult | null {
  return MANAPOOL_CONNECT_RESULTS.find((result) => result === value) ?? null;
}
