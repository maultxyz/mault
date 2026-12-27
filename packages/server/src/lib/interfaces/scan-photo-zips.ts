import type { ListedObject } from "./object-storage";
import type { ZipFileEntry } from "./zip-file";

export interface ScanPhotoZipStorage {
  write: (key: string, body: Buffer) => Promise<void>;
  read: (key: string) => Promise<Buffer | null>;
  open: (key: string) => Promise<AsyncIterable<Uint8Array>>;
  list: (prefix: string) => Promise<ListedObject[]>;
  remove: (keys: string[]) => Promise<void>;
}

export interface ScanPhotoZipTarget {
  orgId: string;
  guid: string;
}

export interface ScanPhotoZipPartList {
  startIndex: number;
  itemCount: number;
  byteLength: number;
  entries: ZipFileEntry[];
}

export interface ScanPhotoZipManifest {
  fileName: string;
  startedByUserId: string | null;
  partStartIndexes: number[];
  byteLength: number;
}

export interface ScanPhotoZipTicket extends ScanPhotoZipTarget {
  expiresAt: number;
}

export interface ScanPhotoZipFile {
  fileName: string;
  byteLength: number;
  body: AsyncIterable<Uint8Array>;
}

export interface ScanPhotoZipCard {
  id: number;
  position: number;
  cardName: string | null;
  setCode: string | null;
  collectorNumber: string | null;
  isFoil: boolean;
  scannedAt: Date;
  capturedImageDataUrl: string | null;
  capturedImageKey: string | null;
  capturedBackImageDataUrl: string | null;
  capturedBackImageKey: string | null;
}
