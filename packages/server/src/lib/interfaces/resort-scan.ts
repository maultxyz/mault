import type { StoredScanImage } from "./scan-images";

export interface FindCardToResortInput {
  collectionId: number;
  cardId: string;
  scanIsFoil: boolean;
  resortStartedAt: Date | null;
  workflowRunStartedAt: Date | null;
}

export interface CardToResort {
  id: number;
  scanId: string | null;
  isFoil: boolean;
  foilType: string | null;
  stamp: string | null;
  condition: string;
  cardmarketCondition: string | null;
  hasCapturedImage: boolean;
  scannedAt: Date;
  scannedByUserId: string | null;
  scannedByDeviceId: number | null;
  locationId: number | null;
}

export interface MoveResortedCardInput {
  resortedCard: CardToResort;
  orgId: string;
  collectionId: number;
  scanId: string;
  scannedAt: number;
  startsStorageBatch: boolean;
  binNumber: number | null | undefined;
  scannedByUserId: string;
  scannedByDeviceId: number | null;
  capturedImage: StoredScanImage | null;
  capturedBackImage: StoredScanImage | null;
}
