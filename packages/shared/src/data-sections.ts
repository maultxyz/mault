import type { DataSectionKey, DataSections } from "./interfaces/app-settings.interface";

export function isDataSectionOn(
  dataSections: DataSections | null | undefined,
  key: DataSectionKey,
): boolean {
  return dataSections?.[key] !== false;
}
