import type {
  SorterDiagnostics,
  SorterWifiUpdateStatus,
} from "@magic-vault/shared";

export type SorterWifiUpdateStartResult =
  | { ok: true }
  | { ok: false; error: string | null };

export interface SorterStatusDetails {
  diagnostics: SorterDiagnostics | null;
  wifiUpdate: SorterWifiUpdateStatus | null;
  startWifiUpdate: (version: string) => Promise<SorterWifiUpdateStartResult>;
}

export interface SorterWifiUpdateNoticeProps {
  status: SorterWifiUpdateStatus;
}

export interface SorterHealthDetailsProps {
  diagnostics: SorterDiagnostics;
}
