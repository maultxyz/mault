export interface ScanPhotoZipRequest {
  scanIds: string[];
  name: string;
}

export interface ScanPhotoZipDownload {
  path: string;
  fileName: string;
}

export interface ScanPhotoZipAccess {
  isOffered: boolean;
  isPlanLocked: boolean;
}

export interface ScanPhotoFileNameInput {
  position: number;
  cardCount: number;
  cardName: string | null;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  isBack: boolean;
}
