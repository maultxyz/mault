import type { ConditionMultipliers } from "./card-condition.interface";
import type { PriceSource } from "./price-source.interface";

export interface OrgSettings {
  primaryColor: string | null;
  scannerLayout: "horizontal" | "vertical";
  discordNotifyOnScan: boolean;
  discordScanUseThreads: boolean;
  sessionWrappedEnabled: boolean;
  ocrEnabled: boolean;
  highAccuracyScans: boolean;
  foilDetectionEnabled: boolean;
  foilLightingCheckEnabled?: boolean;
  foilGlintCheckEnabled?: boolean;
  foilStarDetectionEnabled: boolean;
  scanLedsEnabled?: boolean;
  saveFullResolutionScanPhotos?: boolean;
  watermarkScanImageDownloads?: boolean;
  correctionBinPrompt: boolean;
  confirmCardCorrections?: boolean;
  pauseScanningOnDeploy: boolean;
  pauseOnUnidentifiedScans?: boolean;
  pauseOnAmbiguousScans?: boolean;
  leaderboardOptIn: boolean;
  unmatchedCardsInGrid: boolean;
  correctionAutoCloseSeconds: number | null;
  priceSource: PriceSource;
  conditionMultipliers: ConditionMultipliers;
  discordGuildId: string | null;
  canManageOrgSettings?: boolean;
}
