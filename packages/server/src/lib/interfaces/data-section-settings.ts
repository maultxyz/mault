import type { DataSections } from "@magic-vault/shared";

export interface DataSectionsApplyResult {
  changed: boolean;
  dataSections: DataSections;
}
