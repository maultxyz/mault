import { hash } from "fast-sha256";
import type { PinnedModel } from "@magic-vault/shared";
import type { VisionModelDownloadProgress } from "@/lib/interfaces/scanner";

const DB_NAME = "magic-vault-vision-models";
const STORE_NAME = "models";
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function readCached(key: string): Promise<ArrayBuffer | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve((req.result as ArrayBuffer | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeCached(key: string, buffer: ArrayBuffer): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(buffer, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle) {
    const digest = await subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Array.from(hash(new Uint8Array(buffer)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

let downloads: ReadonlyMap<string, VisionModelDownloadProgress> = new Map();
const downloadListeners = new Set<() => void>();

function setDownloadProgress(sha256: string, progress: VisionModelDownloadProgress | null): void {
  const next = new Map(downloads);
  if (progress) next.set(sha256, progress);
  else next.delete(sha256);
  downloads = next;
  downloadListeners.forEach((listener) => listener());
}

function downloadPercent(progress: VisionModelDownloadProgress): number | null {
  return progress.totalBytes ? Math.floor((progress.receivedBytes / progress.totalBytes) * 100) : null;
}

export function getModelDownloads(): ReadonlyMap<string, VisionModelDownloadProgress> {
  return downloads;
}

export function subscribeModelDownloads(listener: () => void): () => void {
  downloadListeners.add(listener);
  return () => {
    downloadListeners.delete(listener);
  };
}

async function readWithProgress(res: Response, sha256: string): Promise<ArrayBuffer> {
  const totalBytes = Number(res.headers.get("content-length")) || null;
  let progress: VisionModelDownloadProgress = { receivedBytes: 0, totalBytes };
  setDownloadProgress(sha256, progress);
  if (!res.body) return res.arrayBuffer();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    const next = { receivedBytes: progress.receivedBytes + value.byteLength, totalBytes };
    if (downloadPercent(next) !== downloadPercent(progress)) setDownloadProgress(sha256, next);
    progress = next;
  }
  const buffer = new Uint8Array(progress.receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return buffer.buffer;
}

export async function fetchPinnedModel(model: PinnedModel): Promise<ArrayBuffer> {
  const cached = await readCached(model.sha256);
  if (cached) return cached;

  const url = `https://huggingface.co/${model.repo}/resolve/${model.revision}/${model.filename}`;
  let buffer: ArrayBuffer;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to download ${url}: ${res.status} ${res.statusText}`);
    }
    buffer = await readWithProgress(res, model.sha256);
  } finally {
    setDownloadProgress(model.sha256, null);
  }

  const digest = await sha256Hex(buffer);
  if (digest !== model.sha256) {
    throw new Error(
      `Checksum mismatch for ${model.repo}/${model.filename}: expected ${model.sha256}, got ${digest}`,
    );
  }

  await writeCached(model.sha256, buffer);
  return buffer;
}
