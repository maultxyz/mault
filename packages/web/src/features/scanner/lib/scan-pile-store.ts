import { scanPileGroupKey, type ScanPileCard, type ScanPileScope } from "@magic-vault/shared";
import {
  SCAN_PILE_DB_NAME,
  SCAN_PILE_DB_VERSION,
  SCAN_PILE_FILING_CHOICES_STORAGE_KEY,
  SCAN_PILE_STORE_NAME,
} from "@/lib/constants/scanner";
import { EMPTY_SCAN_PILE, EMPTY_SCAN_PILE_FILING_CHOICES } from "@/lib/constants/scan-pile";
import type { ScanPileFilingChoices, ScanPileStoreState } from "@/lib/interfaces/scanner";

const listeners = new Set<() => void>();
const pilesByOwnerKey = new Map<string, ScanPileStoreState>();
const loadingOwnerKeys = new Set<string>();
let dbPromise: Promise<IDBDatabase> | null = null;
let filingChoicesByOrgId = readFilingChoices();

function notify(): void {
  for (const listener of listeners) listener();
}

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(SCAN_PILE_DB_NAME, SCAN_PILE_DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(SCAN_PILE_STORE_NAME)) {
        request.result.createObjectStore(SCAN_PILE_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).catch((err) => {
    dbPromise = null;
    throw err;
  });
  return dbPromise;
}

async function loadPile(ownerKey: string): Promise<ScanPileStoreState> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(SCAN_PILE_STORE_NAME, "readonly").objectStore(SCAN_PILE_STORE_NAME).get(ownerKey);
    request.onsuccess = () => {
      const stored = request.result as Partial<ScanPileStoreState> | undefined;
      resolve({
        scope: stored?.scope ?? null,
        languagesByGameKey: stored?.languagesByGameKey,
        cards: Array.isArray(stored?.cards) ? stored.cards : [],
      });
    };
    request.onerror = () => reject(request.error);
  });
}

async function storePile(ownerKey: string, pile: ScanPileStoreState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SCAN_PILE_STORE_NAME, "readwrite");
      tx.objectStore(SCAN_PILE_STORE_NAME).put(pile, ownerKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch (err) {
    console.error("Failed to save the scan pile:", err);
  }
}

export function scanPileOwnerKey(orgId: string, userId: string): string {
  return `${orgId}_${userId}`;
}

export function subscribeToScanPiles(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function readScanPile(ownerKey: string | null): ScanPileStoreState {
  if (!ownerKey) return EMPTY_SCAN_PILE;
  const cached = pilesByOwnerKey.get(ownerKey);
  if (cached) return cached;
  if (!loadingOwnerKeys.has(ownerKey)) {
    loadingOwnerKeys.add(ownerKey);
    void loadPile(ownerKey)
      .catch((err: unknown) => {
        console.error("Failed to load the scan pile:", err);
        return EMPTY_SCAN_PILE;
      })
      .then((loaded) => {
        loadingOwnerKeys.delete(ownerKey);
        if (pilesByOwnerKey.has(ownerKey)) return;
        pilesByOwnerKey.set(ownerKey, loaded);
        notify();
      });
  }
  return EMPTY_SCAN_PILE;
}

function writePile(ownerKey: string, next: ScanPileStoreState): void {
  pilesByOwnerKey.set(ownerKey, next);
  notify();
  void storePile(ownerKey, next);
}

export function addScanPileCard(ownerKey: string, card: ScanPileCard): void {
  const pile = readScanPile(ownerKey);
  writePile(ownerKey, { ...pile, cards: [card, ...pile.cards] });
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
  writePile(ownerKey, {
    ...pile,
    cards: [...cards.filter((card) => !knownScanIds.has(card.scanId)), ...pile.cards].sort(
      (first, second) => second.scannedAt - first.scannedAt,
    ),
  });
}

export function removeScanPileCards(ownerKey: string, scanIds: readonly string[]): void {
  const removing = new Set(scanIds);
  const pile = readScanPile(ownerKey);
  writePile(ownerKey, { ...pile, cards: pile.cards.filter((card) => !removing.has(card.scanId)) });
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

function readFilingChoices(): Record<string, ScanPileFilingChoices> {
  try {
    const raw = localStorage.getItem(SCAN_PILE_FILING_CHOICES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ScanPileFilingChoices>) : {};
  } catch {
    return {};
  }
}

export function readScanPileFilingChoicesByOrgId(): Record<string, ScanPileFilingChoices> {
  return filingChoicesByOrgId;
}

export function saveScanPileFilingChoices(orgId: string, choices: ScanPileFilingChoices): void {
  filingChoicesByOrgId = { ...filingChoicesByOrgId, [orgId]: choices };
  try {
    localStorage.setItem(SCAN_PILE_FILING_CHOICES_STORAGE_KEY, JSON.stringify(filingChoicesByOrgId));
  } catch {}
  notify();
}

export function rememberScanPileCollection(orgId: string, gameKey: string, lang: string, collectionGuid: string): void {
  const choices = filingChoicesByOrgId[orgId] ?? EMPTY_SCAN_PILE_FILING_CHOICES;
  saveScanPileFilingChoices(orgId, {
    ...choices,
    collectionGuidsByGameLang: { ...choices.collectionGuidsByGameLang, [scanPileGroupKey(gameKey, lang)]: collectionGuid },
  });
}
