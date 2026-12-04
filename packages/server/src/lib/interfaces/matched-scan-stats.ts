import type { PlayingCardWithDistance } from "@magic-vault/shared";

export interface MatchedScanStatsRecord {
  orgId: string;
  scanId: string;
  card: PlayingCardWithDistance;
  hasAlternatives: boolean;
  scannedAt: number;
  vectorizedOn: unknown;
  scannedByUserId: string | null;
  deviceGuid: string | null | undefined;
}
