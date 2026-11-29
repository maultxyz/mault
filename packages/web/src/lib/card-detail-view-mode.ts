import {
  CARD_DETAIL_VIEW_MODES,
  DEFAULT_CARD_DETAIL_VIEW_MODE,
} from "@/lib/constants/cards";
import { CARD_DETAIL_VIEW_MODE_STORAGE_KEY } from "@/lib/constants/storage-keys";
import type { CardDetailViewMode } from "@/lib/interfaces/cards";

const listeners = new Set<() => void>();
let currentMode: CardDetailViewMode | null = null;

function readStoredMode(): CardDetailViewMode {
  try {
    const stored = localStorage.getItem(CARD_DETAIL_VIEW_MODE_STORAGE_KEY);
    return CARD_DETAIL_VIEW_MODES.find((mode) => mode === stored) ?? DEFAULT_CARD_DETAIL_VIEW_MODE;
  } catch {
    return DEFAULT_CARD_DETAIL_VIEW_MODE;
  }
}

export function getCardDetailViewMode(): CardDetailViewMode {
  currentMode ??= readStoredMode();
  return currentMode;
}

export function getServerCardDetailViewMode(): CardDetailViewMode {
  return DEFAULT_CARD_DETAIL_VIEW_MODE;
}

export function setCardDetailViewMode(mode: CardDetailViewMode): void {
  currentMode = mode;
  try {
    localStorage.setItem(CARD_DETAIL_VIEW_MODE_STORAGE_KEY, mode);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function subscribeToCardDetailViewMode(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== CARD_DETAIL_VIEW_MODE_STORAGE_KEY) return;
    currentMode = readStoredMode();
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
