import { createReadStream } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { SCAN_PHOTO_ZIP_CONTENT_TYPE } from "@magic-vault/shared";
import { OBJECT_STORAGE_ENABLED } from "./constants/object-storage";
import type { ScanPhotoZipStorage } from "./interfaces/scan-photo-zips";
import { maultStateDirectory } from "./mault-state-directory";
import {
  deleteObjectsAndWait,
  getObject,
  isObjectMissingError,
  listObjects,
  openObject,
  putObject,
} from "./object-storage";

function isMissingFileError(error: unknown): boolean {
  return (error as NodeJS.ErrnoException | null)?.code === "ENOENT";
}

export function createLocalScanPhotoZipStorage(rootDirectory: string): ScanPhotoZipStorage {
  const pathOf = (key: string) => join(rootDirectory, ...key.split("/"));
  return {
    async write(key, body) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(`${path}.tmp`, body);
      await rename(`${path}.tmp`, path);
    },
    read: (key) =>
      readFile(pathOf(key)).catch((error: unknown) => {
        if (isMissingFileError(error)) return null;
        throw error;
      }),
    open: async (key) => createReadStream(pathOf(key)),
    async list(prefix) {
      const entries = await readdir(pathOf(prefix), { recursive: true, withFileTypes: true }).catch(
        (error: unknown) => {
          if (isMissingFileError(error)) return [];
          throw error;
        },
      );
      return Promise.all(
        entries
          .filter((entry) => entry.isFile())
          .map(async (entry) => {
            const path = join(entry.parentPath, entry.name);
            const key = relative(rootDirectory, path).split(sep).join("/");
            return { key, modifiedAt: (await stat(path)).mtime };
          }),
      );
    },
    async remove(keys) {
      await Promise.all(keys.map((key) => rm(pathOf(key), { force: true })));
    },
  };
}

const objectScanPhotoZipStorage: ScanPhotoZipStorage = {
  write: (key, body) => putObject(key, body, SCAN_PHOTO_ZIP_CONTENT_TYPE),
  read: (key) =>
    getObject(key).catch((error: unknown) => {
      if (isObjectMissingError(error)) return null;
      throw error;
    }),
  open: openObject,
  list: listObjects,
  async remove(keys) {
    await deleteObjectsAndWait(keys);
  },
};

export const scanPhotoZipStorage: ScanPhotoZipStorage = OBJECT_STORAGE_ENABLED
  ? objectScanPhotoZipStorage
  : createLocalScanPhotoZipStorage(maultStateDirectory());
