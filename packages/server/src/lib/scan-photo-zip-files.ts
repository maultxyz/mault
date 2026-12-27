import { randomBytes } from "node:crypto";
import { BULK_JOB_NOTICE_RETENTION_DAYS, SCAN_PHOTO_ZIPS_PATH } from "@magic-vault/shared";
import { registerMapCache } from "./cache-registry";
import {
  SCAN_PHOTO_ZIP_DIRECTORY_FILE,
  SCAN_PHOTO_ZIP_MANIFEST_FILE,
  SCAN_PHOTO_ZIP_PART_LIST_READ_CONCURRENCY,
  SCAN_PHOTO_ZIP_PART_NAME_DIGITS,
  SCAN_PHOTO_ZIP_STORAGE_PREFIX,
  SCAN_PHOTO_ZIP_TICKET_QUERY_PARAM,
  SCAN_PHOTO_ZIP_TICKET_TTL_MS,
} from "./constants/scan-photo-zips";
import { ONE_DAY_MS } from "./constants/timing";
import type {
  ScanPhotoZipFile,
  ScanPhotoZipManifest,
  ScanPhotoZipPartList,
  ScanPhotoZipStorage,
  ScanPhotoZipTarget,
  ScanPhotoZipTicket,
} from "./interfaces/scan-photo-zips";
import type { ZipFileEntry, ZipFileInput } from "./interfaces/zip-file";
import { mapWithConcurrency } from "./map-with-concurrency";
import { scanPhotoZipStorage } from "./scan-photo-zip-storage";
import { buildZipDirectory, buildZipPart } from "./zip-file";

const tickets = new Map<string, ScanPhotoZipTicket>();
registerMapCache("scanPhotoZips.tickets", tickets, { hasSecretKeys: true });

function orgPrefix(orgId: string): string {
  return `${SCAN_PHOTO_ZIP_STORAGE_PREFIX}${orgId}/`;
}

function zipPrefix({ orgId, guid }: ScanPhotoZipTarget): string {
  return `${orgPrefix(orgId)}${guid}/`;
}

function partKey(target: ScanPhotoZipTarget, startIndex: number, extension: "bin" | "json"): string {
  return `${zipPrefix(target)}part-${String(startIndex).padStart(SCAN_PHOTO_ZIP_PART_NAME_DIGITS, "0")}.${extension}`;
}

async function readJson<T>(storage: ScanPhotoZipStorage, key: string): Promise<T | null> {
  const body = await storage.read(key);
  return body ? (JSON.parse(body.toString("utf8")) as T) : null;
}

export async function writeScanPhotoZipPart(
  target: ScanPhotoZipTarget,
  startIndex: number,
  itemCount: number,
  files: ZipFileInput[],
  storage = scanPhotoZipStorage,
): Promise<void> {
  const { body, entries } = buildZipPart(files);
  const list: ScanPhotoZipPartList = { startIndex, itemCount, byteLength: body.length, entries };
  await storage.write(partKey(target, startIndex, "bin"), body);
  await storage.write(partKey(target, startIndex, "json"), Buffer.from(JSON.stringify(list)));
}

async function loadPartListsInOrder(
  target: ScanPhotoZipTarget,
  totalCount: number,
  storage: ScanPhotoZipStorage,
): Promise<ScanPhotoZipPartList[]> {
  const partListKeys = (await storage.list(zipPrefix(target)))
    .map((object) => object.key)
    .filter((key) => key.endsWith(".json") && !key.endsWith(SCAN_PHOTO_ZIP_MANIFEST_FILE));
  const lists = await mapWithConcurrency(partListKeys, SCAN_PHOTO_ZIP_PART_LIST_READ_CONCURRENCY, (key) =>
    readJson<ScanPhotoZipPartList>(storage, key),
  );
  const listByStartIndex = new Map(lists.flatMap((list) => (list ? [[list.startIndex, list] as const] : [])));
  const ordered: ScanPhotoZipPartList[] = [];
  let nextStartIndex = 0;
  while (nextStartIndex < totalCount) {
    const list = listByStartIndex.get(nextStartIndex);
    if (!list) throw new Error(`Photo ZIP ${target.guid} is missing the part at ${nextStartIndex}`);
    ordered.push(list);
    nextStartIndex += list.itemCount;
  }
  return ordered;
}

export async function completeScanPhotoZip(
  target: ScanPhotoZipTarget,
  { fileName, startedByUserId, totalCount }: Pick<ScanPhotoZipManifest, "fileName" | "startedByUserId"> & { totalCount: number },
  storage = scanPhotoZipStorage,
): Promise<void> {
  const parts = await loadPartListsInOrder(target, totalCount, storage);
  const entries: ZipFileEntry[] = [];
  let directoryOffset = 0;
  for (const part of parts) {
    for (const entry of part.entries) entries.push({ ...entry, offset: directoryOffset + entry.offset });
    directoryOffset += part.byteLength;
  }
  const directory = buildZipDirectory(entries, directoryOffset);
  await storage.write(`${zipPrefix(target)}${SCAN_PHOTO_ZIP_DIRECTORY_FILE}`, directory);
  const manifest: ScanPhotoZipManifest = {
    fileName,
    startedByUserId,
    partStartIndexes: parts.map((part) => part.startIndex),
    byteLength: directoryOffset + directory.length,
  };
  await storage.write(
    `${zipPrefix(target)}${SCAN_PHOTO_ZIP_MANIFEST_FILE}`,
    Buffer.from(JSON.stringify(manifest)),
  );
}

function readManifest(target: ScanPhotoZipTarget, storage: ScanPhotoZipStorage): Promise<ScanPhotoZipManifest | null> {
  return readJson<ScanPhotoZipManifest>(storage, `${zipPrefix(target)}${SCAN_PHOTO_ZIP_MANIFEST_FILE}`);
}

export async function findScanPhotoZipFor(
  target: ScanPhotoZipTarget,
  userId: string,
  storage = scanPhotoZipStorage,
): Promise<ScanPhotoZipManifest | null> {
  const manifest = await readManifest(target, storage);
  return manifest?.startedByUserId === userId ? manifest : null;
}

export async function openScanPhotoZip(
  target: ScanPhotoZipTarget,
  storage = scanPhotoZipStorage,
): Promise<ScanPhotoZipFile | null> {
  const manifest = await readManifest(target, storage);
  if (!manifest) return null;
  const keys = [
    ...manifest.partStartIndexes.map((startIndex) => partKey(target, startIndex, "bin")),
    `${zipPrefix(target)}${SCAN_PHOTO_ZIP_DIRECTORY_FILE}`,
  ];
  async function* body(): AsyncGenerator<Uint8Array> {
    for (const key of keys) yield* await storage.open(key);
  }
  return { fileName: manifest.fileName, byteLength: manifest.byteLength, body: body() };
}

export function createScanPhotoZipDownloadPath(target: ScanPhotoZipTarget): string {
  const now = Date.now();
  for (const [ticket, { expiresAt }] of tickets) if (expiresAt <= now) tickets.delete(ticket);
  const ticket = randomBytes(32).toString("base64url");
  tickets.set(ticket, { ...target, expiresAt: now + SCAN_PHOTO_ZIP_TICKET_TTL_MS });
  return `${SCAN_PHOTO_ZIPS_PATH}/${target.guid}/file?${SCAN_PHOTO_ZIP_TICKET_QUERY_PARAM}=${ticket}`;
}

export function scanPhotoZipTargetForTicket(guid: string, ticket: string | undefined): ScanPhotoZipTarget | null {
  const found = ticket ? tickets.get(ticket) : undefined;
  if (!found || found.guid !== guid || found.expiresAt <= Date.now()) return null;
  return { orgId: found.orgId, guid };
}

async function removeUnder(prefix: string, storage: ScanPhotoZipStorage): Promise<void> {
  await storage.remove((await storage.list(prefix)).map((object) => object.key));
}

function removeInBackground(prefix: string): void {
  removeUnder(prefix, scanPhotoZipStorage).catch((error: unknown) =>
    console.error("[scan-photo-zips] cleanup failed:", error),
  );
}

export function removeScanPhotoZip(target: ScanPhotoZipTarget): void {
  removeInBackground(zipPrefix(target));
}

export function removeOrgScanPhotoZips(orgId: string): void {
  removeInBackground(orgPrefix(orgId));
}

export async function removeExpiredScanPhotoZips(storage = scanPhotoZipStorage): Promise<number> {
  const oldestKept = Date.now() - BULK_JOB_NOTICE_RETENTION_DAYS * ONE_DAY_MS;
  const expiredKeys = (await storage.list(SCAN_PHOTO_ZIP_STORAGE_PREFIX))
    .filter((object) => object.modifiedAt.getTime() < oldestKept)
    .map((object) => object.key);
  await storage.remove(expiredKeys);
  return expiredKeys.length;
}
