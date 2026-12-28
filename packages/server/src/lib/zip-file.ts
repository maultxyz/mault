import { crc32 } from "node:zlib";
import {
  ZIP64_DIRECTORY_END_LOCATOR_SIGNATURE,
  ZIP64_DIRECTORY_END_LOCATOR_SIZE,
  ZIP64_DIRECTORY_END_SIGNATURE,
  ZIP64_DIRECTORY_END_SIZE,
  ZIP64_DIRECTORY_END_SIZE_FIELD_OFFSET,
  ZIP64_EXTRA_FIELD_ID,
  ZIP64_OFFSET_EXTRA_FIELD_DATA_SIZE,
  ZIP64_VERSION_NEEDED,
  ZIP_DIRECTORY_END_SIGNATURE,
  ZIP_DIRECTORY_END_SIZE,
  ZIP_DIRECTORY_HEADER_SIGNATURE,
  ZIP_DIRECTORY_HEADER_SIZE,
  ZIP_FIRST_YEAR,
  ZIP_LOCAL_HEADER_SIGNATURE,
  ZIP_LOCAL_HEADER_SIZE,
  ZIP_MAX_UINT16,
  ZIP_MAX_UINT32,
  ZIP_STORED_METHOD,
  ZIP_UTF8_NAMES_FLAG,
  ZIP_VERSION_NEEDED,
} from "./constants/zip-file";
import type { ZipFileEntry, ZipFileInput, ZipPart } from "./interfaces/zip-file";

function dosTimeAndDate(timestampMs: number): { time: number; date: number } {
  const moment = new Date(timestampMs);
  const year = Math.max(moment.getUTCFullYear(), ZIP_FIRST_YEAR);
  return {
    time: (moment.getUTCHours() << 11) | (moment.getUTCMinutes() << 5) | (moment.getUTCSeconds() >> 1),
    date: ((year - ZIP_FIRST_YEAR) << 9) | ((moment.getUTCMonth() + 1) << 5) | moment.getUTCDate(),
  };
}

function writeSharedHeaderFields(header: Buffer, start: number, entry: ZipFileEntry, nameLength: number): void {
  const { time, date } = dosTimeAndDate(entry.modifiedAtMs);
  header.writeUInt16LE(ZIP_UTF8_NAMES_FLAG, start);
  header.writeUInt16LE(ZIP_STORED_METHOD, start + 2);
  header.writeUInt16LE(time, start + 4);
  header.writeUInt16LE(date, start + 6);
  header.writeUInt32LE(entry.crc32, start + 8);
  header.writeUInt32LE(entry.size, start + 12);
  header.writeUInt32LE(entry.size, start + 16);
  header.writeUInt16LE(nameLength, start + 20);
}

function localHeader(entry: ZipFileEntry): Buffer {
  const name = Buffer.from(entry.name, "utf8");
  const header = Buffer.alloc(ZIP_LOCAL_HEADER_SIZE);
  header.writeUInt32LE(ZIP_LOCAL_HEADER_SIGNATURE, 0);
  header.writeUInt16LE(ZIP_VERSION_NEEDED, 4);
  writeSharedHeaderFields(header, 6, entry, name.length);
  return Buffer.concat([header, name]);
}

function zip64OffsetField(offset: number): Buffer {
  const field = Buffer.alloc(4 + ZIP64_OFFSET_EXTRA_FIELD_DATA_SIZE);
  field.writeUInt16LE(ZIP64_EXTRA_FIELD_ID, 0);
  field.writeUInt16LE(ZIP64_OFFSET_EXTRA_FIELD_DATA_SIZE, 2);
  field.writeBigUInt64LE(BigInt(offset), 4);
  return field;
}

function directoryHeader(entry: ZipFileEntry): Buffer {
  const name = Buffer.from(entry.name, "utf8");
  const needsZip64 = entry.offset >= ZIP_MAX_UINT32;
  const extra = needsZip64 ? zip64OffsetField(entry.offset) : Buffer.alloc(0);
  const version = needsZip64 ? ZIP64_VERSION_NEEDED : ZIP_VERSION_NEEDED;
  const header = Buffer.alloc(ZIP_DIRECTORY_HEADER_SIZE);
  header.writeUInt32LE(ZIP_DIRECTORY_HEADER_SIGNATURE, 0);
  header.writeUInt16LE(version, 4);
  header.writeUInt16LE(version, 6);
  writeSharedHeaderFields(header, 8, entry, name.length);
  header.writeUInt16LE(extra.length, 30);
  header.writeUInt32LE(needsZip64 ? ZIP_MAX_UINT32 : entry.offset, 42);
  return Buffer.concat([header, name, extra]);
}

function zip64DirectoryEnd(entryCount: number, directorySize: number, directoryOffset: number): Buffer {
  const end = Buffer.alloc(ZIP64_DIRECTORY_END_SIZE);
  end.writeUInt32LE(ZIP64_DIRECTORY_END_SIGNATURE, 0);
  end.writeBigUInt64LE(BigInt(ZIP64_DIRECTORY_END_SIZE - ZIP64_DIRECTORY_END_SIZE_FIELD_OFFSET), 4);
  end.writeUInt16LE(ZIP64_VERSION_NEEDED, 12);
  end.writeUInt16LE(ZIP64_VERSION_NEEDED, 14);
  end.writeBigUInt64LE(BigInt(entryCount), 24);
  end.writeBigUInt64LE(BigInt(entryCount), 32);
  end.writeBigUInt64LE(BigInt(directorySize), 40);
  end.writeBigUInt64LE(BigInt(directoryOffset), 48);
  const locator = Buffer.alloc(ZIP64_DIRECTORY_END_LOCATOR_SIZE);
  locator.writeUInt32LE(ZIP64_DIRECTORY_END_LOCATOR_SIGNATURE, 0);
  locator.writeBigUInt64LE(BigInt(directoryOffset + directorySize), 8);
  locator.writeUInt32LE(1, 16);
  return Buffer.concat([end, locator]);
}

export function buildZipPart(files: ZipFileInput[]): ZipPart {
  const chunks: Buffer[] = [];
  const entries: ZipFileEntry[] = [];
  let offset = 0;
  for (const { name, body, modifiedAt } of files) {
    const entry = { name, size: body.length, crc32: crc32(body), modifiedAtMs: modifiedAt.getTime(), offset };
    const header = localHeader(entry);
    chunks.push(header, body);
    entries.push(entry);
    offset += header.length + body.length;
  }
  return { body: Buffer.concat(chunks), entries };
}

export function buildZipDirectory(entries: ZipFileEntry[], directoryOffset: number): Buffer {
  const directory = Buffer.concat(entries.map(directoryHeader));
  const needsZip64 =
    entries.length >= ZIP_MAX_UINT16 || directoryOffset >= ZIP_MAX_UINT32 || directory.length >= ZIP_MAX_UINT32;
  const end = Buffer.alloc(ZIP_DIRECTORY_END_SIZE);
  end.writeUInt32LE(ZIP_DIRECTORY_END_SIGNATURE, 0);
  end.writeUInt16LE(Math.min(entries.length, ZIP_MAX_UINT16), 8);
  end.writeUInt16LE(Math.min(entries.length, ZIP_MAX_UINT16), 10);
  end.writeUInt32LE(Math.min(directory.length, ZIP_MAX_UINT32), 12);
  end.writeUInt32LE(Math.min(directoryOffset, ZIP_MAX_UINT32), 16);
  return Buffer.concat([
    directory,
    ...(needsZip64 ? [zip64DirectoryEnd(entries.length, directory.length, directoryOffset)] : []),
    end,
  ]);
}
