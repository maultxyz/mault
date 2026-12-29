import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { prepareScanPileCard, scanPanelAlternatives } from "@magic-vault/shared";
import { useOrg } from "@/features/companies/api/use-organization";
import { orgSettingsQueryOptions } from "@/features/companies/api/org-settings";
import { useScannedCards } from "@/features/scanner/api/use-scanned-cards";
import { useYugiohEditionDetection } from "@/features/scanner/api/use-yugioh-edition-detection";
import { generateScanId } from "@/lib/utils";
import type { AddScanToPile, ScanPileState } from "@/lib/interfaces/scanner";

export function useScanPileCapture(scanPile: ScanPileState): AddScanToPile {
  const { sessionScans, forceFoilType, scanCondition, scanCardmarketCondition } = useScannedCards();
  const { activeOrg } = useOrg();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(activeOrg?.id));
  const { scope, game, add } = scanPile;
  const isFoilStarDetectionEnabled = orgSettings?.foilStarDetectionEnabled ?? false;
  const isYugiohEditionDetectionEnabled = useYugiohEditionDetection();
  return useCallback(
    ([card, ...alternativeMatches], capturedImageUrl, vectorizedOn, details, capturedBackImageUrl) => {
      const scannedScope = details?.pileScope ?? scope;
      if (!scannedScope || !card) return;
      const pileCard = prepareScanPileCard(
        {
          scanId: generateScanId(),
          scannedAt: Date.now(),
          card,
          alternativeMatches,
          capturedImageUrl,
          capturedBackImageUrl,
          vectorizedOn,
          sessionFoilType: forceFoilType,
          foilDetection: details?.diagnostics.foilDetection,
          fallbackFoilTypes: game?.foilTypes ?? [],
          isFoilStarDetectionEnabled,
          isYugiohEditionDetectionEnabled,
          condition: scanCondition,
          cardmarketCondition: scanCardmarketCondition,
          lowConfidenceMatch: details?.lowConfidenceMatch,
          diagnostics: details?.diagnostics,
        },
        scannedScope,
      );
      add(pileCard);
      sessionScans.add({
        scanId: pileCard.scanId,
        scannedAt: pileCard.scannedAt,
        collectionGuid: null,
        gameKey: pileCard.gameKey,
        card: pileCard.card,
        capturedImageUrl: pileCard.capturedImageUrl,
        lowConfidence: !!pileCard.lowConfidenceMatch,
        condition: pileCard.condition,
        isFoil: pileCard.isFoil,
        foilType: pileCard.foilType,
        stamp: pileCard.stamp,
        alternatives: scanPanelAlternatives(pileCard.card, pileCard.alternativeMatches),
        saveState: "inPile",
      });
    },
    [add, forceFoilType, game?.foilTypes, isFoilStarDetectionEnabled, isYugiohEditionDetectionEnabled, scanCardmarketCondition, scanCondition, scope, sessionScans],
  );
}
