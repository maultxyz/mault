import { MANAPOOL_CONNECT_RESULTS } from "./constants/manapool.constant";
import type {
  ManapoolConnectResult,
  ManapoolListingCheckResult,
  ManapoolOrderImportResult,
  ManapoolRemovalResult,
  ManapoolUploadResult,
  ManapoolUploadSummary,
} from "./interfaces/manapool.interface";

function delistedNotices(delistedCopyCount: number) {
  return delistedCopyCount > 0 ? [{ key: "delisted", count: delistedCopyCount }] : [];
}

export function manapoolUploadSummary(result: ManapoolUploadResult): ManapoolUploadSummary {
  const uploaded =
    result.uploadedCopyCount > 0
      ? { key: "uploaded", count: result.uploadedCopyCount }
      : { key: "nothingUploaded" };
  const skipped = result.skipped.map(({ reason, count }) => ({ key: `skipped.${reason}`, count }));
  const error = result.errorCode ? [{ key: `errors.${result.errorCode}` }] : [];
  return {
    tone: result.errorCode ? "error" : result.uploadedCopyCount > 0 ? "success" : "neutral",
    notices: [...error, uploaded, ...skipped, ...delistedNotices(result.delistedCopyCount)],
  };
}

export function manapoolOrderImportSummary(result: ManapoolOrderImportResult): ManapoolUploadSummary {
  if (result.errorCode) return { tone: "error", notices: [{ key: `errors.${result.errorCode}` }] };
  const delisted = delistedNotices(result.delistedCopyCount);
  return result.importedOrderCount > 0
    ? { tone: "success", notices: [{ key: "importedOrders", count: result.importedOrderCount }, ...delisted] }
    : { tone: "neutral", notices: [{ key: "noNewOrders" }, ...delisted] };
}

export function manapoolListingCheckSummary(result: ManapoolListingCheckResult): ManapoolUploadSummary {
  if (result.errorCode) return { tone: "error", notices: [{ key: `errors.${result.errorCode}` }] };
  return result.delistedCopyCount > 0
    ? { tone: "success", notices: delistedNotices(result.delistedCopyCount) }
    : { tone: "neutral", notices: [{ key: "allStillListed" }] };
}

export function toManapoolConnectResult(value: string | null | undefined): ManapoolConnectResult | null {
  return MANAPOOL_CONNECT_RESULTS.find((result) => result === value) ?? null;
}

export function manapoolRemovalSummary(result: ManapoolRemovalResult): ManapoolUploadSummary {
  const error = result.errorCode ? [{ key: `errors.${result.errorCode}` }] : [];
  const removed =
    result.removedCopyCount > 0
      ? [{ key: "removed", count: result.removedCopyCount }]
      : result.errorCode
        ? []
        : [{ key: "nothingRemoved" }];
  const notListed = result.notListedCopyCount > 0 ? [{ key: "notListed", count: result.notListedCopyCount }] : [];
  return {
    tone: result.errorCode ? "error" : result.removedCopyCount > 0 ? "success" : "neutral",
    notices: [...error, ...removed, ...notListed],
  };
}

