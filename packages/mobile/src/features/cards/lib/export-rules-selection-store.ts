import type { ExportRulesSelection } from "@/lib/interfaces/cards";

let exportRulesSelection: ExportRulesSelection | null = null;

export function setExportRulesSelection(selection: ExportRulesSelection): void {
  exportRulesSelection = selection;
}

export function readExportRulesSelection(): ExportRulesSelection | null {
  return exportRulesSelection;
}
