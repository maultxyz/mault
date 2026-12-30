import {
  chooseInPersonTradeGivenCopy,
  inPersonTradeGivenCopySubtitle,
  isScannedTradeCardFoil,
  type InPersonTradeGivenCopy,
  type InPersonTradeSide,
} from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import * as Crypto from "expo-crypto";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { orgSettingsQueryOptions } from "@/features/org/api/org-settings";
import { findInPersonTradeGivenCopies } from "@/features/trade-offers/api/in-person-trades";
import {
  addGivenTradeCard,
  addScannedReceivedCard,
  readInPersonTradeDraft,
  removeGivenTradeCard,
  undoScannedReceivedCard,
} from "@/features/trade-offers/lib/in-person-trade-draft";
import { toOfferedTradeCard } from "@/features/trade-offers/lib/offered-card";
import { useActiveOrgId } from "@/hooks/use-org";
import type { InPersonTradeScan, InPersonTradeScanInput, OfferedTradeCard } from "@/lib/interfaces/trade";

export function useInPersonTradeScan({ collection, showNotice }: InPersonTradeScanInput): InPersonTradeScan {
  const { t } = useTranslation();
  const { data: orgSettings } = useQuery(orgSettingsQueryOptions(useActiveOrgId()));
  const [copyChoices, setCopyChoices] = useState<InPersonTradeGivenCopy[]>([]);
  const finishCopyChoiceRef = useRef<(() => void) | null>(null);

  const waitForCopyChoice = (copies: InPersonTradeGivenCopy[]) =>
    new Promise<void>((resolve) => {
      finishCopyChoiceRef.current = resolve;
      setCopyChoices(copies);
    });
  const closeCopyChoice = () => {
    setCopyChoices([]);
    finishCopyChoiceRef.current?.();
    finishCopyChoiceRef.current = null;
  };
  useEffect(() => () => finishCopyChoiceRef.current?.(), []);

  const giveCopy = (copy: InPersonTradeGivenCopy, isUnsureMatch: boolean) => {
    const isAdded = addGivenTradeCard({
      scanId: copy.scanId,
      name: copy.cardName,
      subtitle: inPersonTradeGivenCopySubtitle(copy, t("trade.foil")),
      imageUrl: copy.imageUrl,
    });
    showNotice(
      isAdded
        ? {
            kind: "added",
            side: "give",
            cardName: copy.cardName,
            isUnsureMatch,
            undo: () => removeGivenTradeCard(copy.scanId),
          }
        : { kind: "limit-reached" },
    );
  };

  const addScannedCard: InPersonTradeScan["addScannedCard"] = async (card, matched, side: InPersonTradeSide) => {
    const gameKey = collection?.game?.key;
    if (!collection || !gameKey) return;
    const isUnsureMatch = matched?.lowConfidenceMatch === true;
    if (side === "give") {
      const choice = chooseInPersonTradeGivenCopy(
        await findInPersonTradeGivenCopies({
          gameKey,
          cardId: card.id,
          cardName: card.name,
          excludedScanIds: readInPersonTradeDraft().given.map((item) => item.scanId),
        }),
      );
      if (readInPersonTradeDraft().receiveCollectionGuid !== collection.guid) return;
      if (choice.kind === "not-owned") showNotice({ kind: "not-owned", cardName: card.name });
      else if (choice.kind === "choose") await waitForCopyChoice(choice.copies);
      else giveCopy(choice.copy, isUnsureMatch);
      return;
    }
    if (readInPersonTradeDraft().receiveCollectionGuid !== collection.guid) return;
    const offered = toOfferedTradeCard(card, collection, {
      isFoil: isScannedTradeCardFoil(card, matched, {
        gameKey,
        fallbackFoilTypes: collection.game?.foilTypes ?? [],
        isFoilStarDetectionEnabled: orgSettings?.foilStarDetectionEnabled ?? false,
      }),
    });
    if (!offered) return;
    const received: OfferedTradeCard = {
      ...offered,
      key: Crypto.randomUUID(),
      quantity: 1,
      ...(card.lang ? { scannedLang: card.lang } : {}),
    };
    showNotice(
      addScannedReceivedCard(received)
        ? {
            kind: "added",
            side: "get",
            cardName: card.name,
            isUnsureMatch,
            undo: () => undoScannedReceivedCard(received),
          }
        : { kind: "limit-reached" },
    );
  };

  return {
    addScannedCard,
    copyChoices,
    chooseCopy: (scanId) => {
      const copy = copyChoices.find((candidate) => candidate.scanId === scanId);
      if (copy) giveCopy(copy, false);
      closeCopyChoice();
    },
    cancelCopyChoice: closeCopyChoice,
  };
}
