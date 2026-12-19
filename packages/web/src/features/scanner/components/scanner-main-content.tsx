import { ScannerBuyShowButton } from "@/features/business/components/scanner-buy-show-button";
import { ScannerBuyPanel } from "@/features/business/components/scanner-buy-panel";
import { CardGrid } from "@/features/cards/components/card-grid";
import { useCollections } from "@/features/collections/api/use-collections";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useScanRemoval } from "@/features/scanner/api/use-scan-removal";
import { ScanMarkBar } from "@/features/scanner/components/scan-mark-bar";
import { ScanRemovalPanel } from "@/features/scanner/components/scan-removal-panel";
import { useUnmatchedView } from "@/features/scanner/api/use-unmatched-view";
import { UnmatchedCardsBrowser } from "@/features/scanner/components/unmatched-cards-browser";
import { RarityGameKeyContext } from "@/lib/rarity-game-key-context";

export function ScannerMainContent() {
  const { isOpen, openIndex, setOpenIndex, close } = useUnmatchedView();
  const { activeCollection } = useCollections();
  const { removeUnmatchedCard, removeAllUnmatchedCards } = useScannedCards();
  const { isRemoveModeEnabled } = useScanRemoval();

  if (isRemoveModeEnabled) return <ScanRemovalPanel />;

  if (isOpen && activeCollection) {
    return (
      <UnmatchedCardsBrowser
        collectionGuid={activeCollection.guid}
        openIndex={openIndex}
        onOpenIndexChange={setOpenIndex}
        canIdentify
        onRemove={removeUnmatchedCard}
        onRemoveAll={removeAllUnmatchedCards}
        onClose={close}
      />
    );
  }
  return (
    <RarityGameKeyContext value={activeCollection?.game?.key ?? null}>
      <ScannerBuyPanel />
      <ScanMarkBar />
      <CardGrid toolbarLeading={<ScannerBuyShowButton />} />
    </RarityGameKeyContext>
  );
}
