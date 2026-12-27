export interface ZipFileInput {
  name: string;
  body: Buffer;
  modifiedAt: Date;
}

export interface ZipFileEntry {
  name: string;
  size: number;
  crc32: number;
  modifiedAtMs: number;
  offset: number;
}

export interface ZipPart {
  body: Buffer;
  entries: ZipFileEntry[];
}
