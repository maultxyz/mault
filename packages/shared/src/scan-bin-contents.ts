import type { BinContentCard } from "./interfaces/collection-cards.interface";

export class SavedBinContentScans {
  private savedScanIds = new Set<string>();

  markSaved(scanId: string) {
    this.savedScanIds.add(scanId);
  }

  forgetAll() {
    this.savedScanIds = new Set();
  }

  startReload(): (current: BinContentCard[], loaded: BinContentCard[]) => BinContentCard[] {
    const savedBeforeReload = new Set(this.savedScanIds);
    return (current, loaded) => {
      const loadedScanIds = new Set(loaded.map((entry) => entry.scanId));
      const onlyHere = current.filter(
        (entry) => !loadedScanIds.has(entry.scanId) && !savedBeforeReload.has(entry.scanId),
      );
      this.savedScanIds = new Set([
        ...loadedScanIds,
        ...[...this.savedScanIds].filter((scanId) => !savedBeforeReload.has(scanId)),
      ]);
      return [...onlyHere, ...loaded];
    };
  }
}
