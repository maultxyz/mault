import {
  CARD_CATALOG_MANIFEST_FILE_NAME,
  CARD_CATALOG_RELEASE_BASE_URL,
  parseCardCatalogManifest,
  type CardCatalogFile,
  type CardCatalogManifest,
} from "@magic-vault/shared";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";
import { createGunzip } from "node:zlib";
import {
  CARD_CATALOG_DOWNLOAD_TIMEOUT_MS,
  CARD_CATALOG_DOWNLOAD_USER_AGENT,
  CARD_CATALOG_MANIFEST_TIMEOUT_MS,
  CARD_CATALOG_SOURCE_ENV,
} from "../constants/card-catalogs";

function isUrl(location: string): boolean {
  return /^https?:\/\//i.test(location);
}

export function cardCatalogSourceLocation(argument: string | undefined): string {
  return (
    argument?.trim() ||
    process.env[CARD_CATALOG_SOURCE_ENV]?.trim() ||
    CARD_CATALOG_RELEASE_BASE_URL
  ).replace(/\/+$/, "");
}

async function fetchFromSource(
  url: string,
  timeoutMs: number,
): Promise<Response> {
  const response = await fetch(url, {
    headers: { "User-Agent": CARD_CATALOG_DOWNLOAD_USER_AGENT },
    redirect: "follow",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok || !response.body) {
    throw new Error(`Downloading ${url} failed with HTTP ${response.status}.`);
  }
  return response;
}

export async function readCardCatalogManifest(
  source: string,
): Promise<CardCatalogManifest> {
  const text = isUrl(source)
    ? await (
        await fetchFromSource(
          `${source}/${CARD_CATALOG_MANIFEST_FILE_NAME}`,
          CARD_CATALOG_MANIFEST_TIMEOUT_MS,
        )
      ).text()
    : await readFile(path.join(source, CARD_CATALOG_MANIFEST_FILE_NAME), "utf8");
  return parseCardCatalogManifest(JSON.parse(text));
}

export async function sha256OfFile(filePath: string): Promise<string> {
  const hash = createHash("sha256");
  await pipeline(createReadStream(filePath), hash);
  return hash.digest("hex");
}

export async function fetchCardCatalogFile(
  source: string,
  file: CardCatalogFile,
  downloadDirectory: string,
): Promise<string> {
  let filePath = path.join(source, file.name);
  if (isUrl(source)) {
    filePath = path.join(downloadDirectory, file.name);
    const response = await fetchFromSource(
      `${source}/${file.name}`,
      CARD_CATALOG_DOWNLOAD_TIMEOUT_MS,
    );
    await pipeline(
      Readable.fromWeb(response.body as WebReadableStream<Uint8Array>),
      createWriteStream(filePath),
    );
  }
  const sha256 = await sha256OfFile(filePath);
  if (sha256 !== file.sha256) {
    if (isUrl(source)) await rm(filePath, { force: true });
    throw new Error(
      `${file.name} is damaged (sha256 ${sha256}, expected ${file.sha256}). Try again.`,
    );
  }
  return filePath;
}

export async function* readCardCatalogLines<T>(
  filePath: string,
): AsyncGenerator<T> {
  const lines = createInterface({
    input: createReadStream(filePath).pipe(createGunzip()),
    crlfDelay: Infinity,
  });
  for await (const line of lines) {
    if (line.trim()) yield JSON.parse(line) as T;
  }
}

export async function readCardCatalogJson<T>(filePath: string): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of createReadStream(filePath).pipe(createGunzip())) {
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as T;
}
