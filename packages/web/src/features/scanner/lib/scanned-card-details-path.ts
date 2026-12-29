import { collectionCardPath } from "@/lib/constants/scanner";
import { catalogCardPath } from "@/lib/constants/search";
import type { SessionScanEntry } from "@/lib/interfaces/scanner";

export function scannedCardDetailsPath(
  entry: SessionScanEntry,
  catalogGameKey: string | null | undefined,
): string | null {
  if (!entry.card) return null;
  if (entry.collectionGuid) return collectionCardPath(entry.collectionGuid, entry.scanId);
  const gameKey = entry.card.gameKey ?? entry.gameKey ?? catalogGameKey;
  return gameKey ? catalogCardPath(gameKey, entry.card.id, "") : null;
}
