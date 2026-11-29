import { CSV_MIME_TYPE } from "./constants";
import type { AttachResult, PendingSync } from "./interfaces";

function candidateFileInputs(): HTMLInputElement[] {
  const inputs = [...document.querySelectorAll<HTMLInputElement>('input[type="file"]')];
  const csvInputs = inputs.filter((input) => {
    const accept = input.accept.toLowerCase();
    return !accept || accept.includes("csv") || accept.includes("text");
  });
  return csvInputs.length > 0 ? csvInputs : inputs;
}

export function attachCsvToPage(pendingSync: PendingSync): AttachResult {
  const inputs = candidateFileInputs();
  if (inputs.length === 0) return { ok: false, reason: "noFileInput" };
  if (inputs.length > 1) return { ok: false, reason: "severalFileInputs" };
  const [input] = inputs;
  const transfer = new DataTransfer();
  transfer.items.add(new File([pendingSync.csv], pendingSync.filename, { type: CSV_MIME_TYPE }));
  input.files = transfer.files;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
  return { ok: true };
}

export function downloadCsv(pendingSync: Pick<PendingSync, "csv" | "filename">): void {
  const url = URL.createObjectURL(new Blob([pendingSync.csv], { type: CSV_MIME_TYPE }));
  const link = document.createElement("a");
  link.href = url;
  link.download = pendingSync.filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
