import type { ScanTimingRecord } from "@magic-vault/shared";

export interface ScanTimingReportProps {
  orgId: string;
}
export interface ScanTimingCardProps {
  record: ScanTimingRecord;
  number: number;
}
export interface ScanTimingTableProps {
  title: string;
  headers: string[];
  rows: (string | number)[][];
}

export interface ScanTimingSettingsChange {
  orgId: string;
  enabled: boolean;
}
