import { Directory, File, Paths } from "expo-file-system";
import { scanPileGroupKey, type ScanPileCard, type ScanPileScope } from "@magic-vault/shared";
import {
  SCAN_PILE_DIR,
  SCAN_PILE_FILE_NAME,
  SCAN_PILE_FILING_CHOICES_KEY,
} from "@/lib/constants/storage-keys";
import { EMPTY_SCAN_PILE, EMPTY_SCAN_PILE_FILING_CHOICES, JPEG_DATA_URL_PREFIX } from "@/lib/constants/scan-pile";
import type { ScanPileFilingChoices, ScanPileStoreState } from "@/lib/interfaces/scanner";
import { readKvJson, writeKvJson } from "@/lib/storage/kv";

const listeners = new Set<() => void>();
const pilesByOwnerKey = new Map<string, ScanPileStoreState>();
const ownerKeysWithCleanedImages = new Set<string>();
let filingChoicesByOrgId = readKvJson<Record<string, ScanPileFilingChoices>>(SCAN_PILE_FILING_CHOICES_KEY, {});

export function scanPileOwnerKey(orgId: string, userId: string): string {
  return `${orgId}_${userId}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

function pileDirectory(ownerKey: string): Directory {
  const directory = new Directory(Paths.document, SCAN_PILE_DIR, ownerKey);
  if (!directory.exists) directory.create({ intermediates: true });
  return directory;
}

function imageFile(ownerKey: string, scanId: string): File {
  return new File(pileDirectory(ownerKey), `${scanId}.jpg`);
}

function withCurrentImagePath(ownerKey: string, card: ScanPileCard): ScanPileCard {
  if (!card.capturedImageUrl?.startsWith("file:")) return card;
  return { ...card, capturedImageUrl: imageFile(ownerKey, card.scanId).uri };
}

function loadPile(ownerKey: string): ScanPileStoreState {
  try {
    const file = new File(pileDirectory(ownerKey), SCAN_PILE_FILE_NAME);
    if (!file.exists) return EMPTY_SCAN_PILE;
    const stored = JSON.parse(file.textSync()) as Partial<ScanPileStoreState>;
    return {
      scope: stored.scope ?? null,
      languagesByGameKey: stored.languagesByGameKey,
      cards: Array.isArray(stored.cards) ? stored.cards.map((card) => withCurrentImagePath(ownerKey, card)) : [],
    };
  } catch {
    return EMPTY_SCAN_PILE;
  }
}

export function subscribeToScanPiles(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readScanPile(ownerKey: string | null): ScanPileStoreState {
  if (!ownerKey) return EMPTY_SCAN_PILE;
  const cached = pilesByOwnerKey.get(ownerKey);
  if (cached) return cached;
  const loaded = loadPile(ownerKey);
  pilesByOwnerKey.set(ownerKey, loaded);
  return loaded;
}

function writePile(ownerKey: string, next: ScanPileStoreState): void {
  pilesByOwnerKey.set(ownerKey, next);
  for (const listener of listeners) listener();
  try {
    const file = new File(pileDirectory(ownerKey), SCAN_PILE_FILE_NAME);
    if (!file.exists) file.create();
    file.write(JSON.stringify(next));
  } catch {}
}

function storeImageFile(ownerKey: string, scanId: string, dataUrl: string | undefined): string | undefined {
  if (!dataUrl?.startsWith(JPEG_DATA_URL_PREFIX)) return dataUrl;
  try {
    const file = imageFile(ownerKey, scanId);
    if (!file.exists) file.create();
    file.write(dataUrl.slice(JPEG_DATA_URL_PREFIX.length), { encoding: "base64" });
    return file.uri;
  } catch {
    return dataUrl;
  }
}

export function addScanPileCard(ownerKey: string, card: ScanPileCard): void {
  const pile = readScanPile(ownerKey);
  const stored = { ...card, capturedImageUrl: storeImageFile(ownerKey, card.scanId, card.capturedImageUrl) };
  writePile(ownerKey, { ...pile, cards: [stored, ...pile.cards] });
}

export function replaceScanPileCard(ownerKey: string, scanId: string, patch: Partial<ScanPileCard>): void {
  const pile = readScanPile(ownerKey);
  writePile(ownerKey, {
    ...pile,
    cards: pile.cards.map((card) => (card.scanId === scanId ? { ...card, ...patch } : card)),
  });
}

export function restoreScanPileCards(ownerKey: string, cards: ScanPileCard[]): void {
  const pile = readScanPile(ownerKey);
  const knownScanIds = new Set(pile.cards.map((card) => card.scanId));
  const restored = cards.filter((card) => !knownScanIds.has(card.scanId));
  writePile(ownerKey, {
    ...pile,
    cards: [...restored, ...pile.cards].sort((first, second) => second.scannedAt - first.scannedAt),
  });
}

export function removeScanPileCards(ownerKey: string, scanIds: readonly string[]): void {
  const removing = new Set(scanIds);
  const pile = readScanPile(ownerKey);
  writePile(ownerKey, { ...pile, cards: pile.cards.filter((card) => !removing.has(card.scanId)) });
}

export function deleteUnusedScanPileImages(ownerKey: string): void {
  if (ownerKeysWithCleanedImages.has(ownerKey)) return;
  ownerKeysWithCleanedImages.add(ownerKey);
  try {
    const keptFileNames = new Set([
      SCAN_PILE_FILE_NAME,
      ...readScanPile(ownerKey).cards.map((card) => `${card.scanId}.jpg`),
    ]);
    for (const entry of pileDirectory(ownerKey).list()) {
      if (entry instanceof File && !keptFileNames.has(entry.name)) entry.delete();
    }
  } catch {}
}

export function setScanPileScope(ownerKey: string, scope: ScanPileScope): void {
  const pile = readScanPile(ownerKey);
  if (
    pile.scope?.gameKey === scope.gameKey &&
    pile.scope.lang === scope.lang &&
    pile.languagesByGameKey?.[scope.gameKey] === scope.lang
  )
    return;
  writePile(ownerKey, {
    ...pile,
    scope,
    languagesByGameKey: { ...pile.languagesByGameKey, [scope.gameKey]: scope.lang },
  });
}

export function clearScanPile(ownerKey: string): void {
  writePile(ownerKey, { scope: null, cards: [] });
}

export async function scanPileImageDataUrl(imageUrl: string | undefined): Promise<string | undefined> {
  if (!imageUrl || imageUrl.startsWith(JPEG_DATA_URL_PREFIX)) return imageUrl;
  try {
    return `${JPEG_DATA_URL_PREFIX}${await new File(imageUrl).base64()}`;
  } catch (error) {
    console.warn("[ScanPile] could not read a scan photo", error);
    return undefined;
  }
}

export function subscribeToScanPileFilingChoices(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readScanPileFilingChoicesByOrgId(): Record<string, ScanPileFilingChoices> {
  return filingChoicesByOrgId;
}

export function rememberScanPileCollection(orgId: string, gameKey: string, lang: string, collectionGuid: string): void {
  const choices = filingChoicesByOrgId[orgId] ?? EMPTY_SCAN_PILE_FILING_CHOICES;
  saveScanPileFilingChoices(orgId, {
    ...choices,
    collectionGuidsByGameLang: { ...choices.collectionGuidsByGameLang, [scanPileGroupKey(gameKey, lang)]: collectionGuid },
  });
}

export function saveScanPileFilingChoices(orgId: string, choices: ScanPileFilingChoices): void {
  filingChoicesByOrgId = { ...filingChoicesByOrgId, [orgId]: choices };
  writeKvJson(SCAN_PILE_FILING_CHOICES_KEY, filingChoicesByOrgId);
  for (const listener of listeners) listener();
}
