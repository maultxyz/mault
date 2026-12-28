import type {
  OfferedCardDraft,
  TradeOfferContextValue,
  TradeOfferProviderProps,
} from "@/lib/interfaces/trade-offers";
import {
  keepTradeOfferCards,
  readTradeOfferDraft,
  saveTradeOfferDraft,
} from "@/features/trade-offers/lib/trade-offer-draft-storage";
import { TradeOfferContext } from "@/lib/trade-offer-context";
import {
  DEFAULT_CARD_CONDITION,
  TRADE_OFFER_OFFERED_CARDS_MAX,
  TRADE_OFFER_WANTED_CARDS_MAX,
  lookingForCardKey,
  type PublicCard,
} from "@magic-vault/shared";
import { toast } from "@/lib/toast";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

export function TradeOfferProvider({ isActive, draftLinkToken, onOpenComposer, children }: TradeOfferProviderProps) {
  const { t } = useTranslation("cards");
  const [wanted, setWanted] = useState<PublicCard[]>(() =>
    draftLinkToken ? (readTradeOfferDraft(draftLinkToken)?.wanted ?? []) : [],
  );
  const [offered, setOffered] = useState<OfferedCardDraft[]>(() =>
    draftLinkToken ? (readTradeOfferDraft(draftLinkToken)?.offered ?? []) : [],
  );

  useEffect(() => {
    if (draftLinkToken) keepTradeOfferCards(draftLinkToken, { wanted, offered });
  }, [draftLinkToken, wanted, offered]);

  const value = useMemo<TradeOfferContextValue>(
    () => ({
      wanted,
      isWanted: (scanId) => wanted.some((entry) => entry.scanId === scanId),
      toggleWanted: (entry) => {
        const isAdding = !wanted.some((item) => item.scanId === entry.scanId);
        if (isAdding && wanted.length >= TRADE_OFFER_WANTED_CARDS_MAX) {
          toast.warning(t("tradeOffers.wantedLimit", { max: TRADE_OFFER_WANTED_CARDS_MAX }));
          return;
        }
        setWanted((current) =>
          current.some((item) => item.scanId === entry.scanId)
            ? current.filter((item) => item.scanId !== entry.scanId)
            : current.length >= TRADE_OFFER_WANTED_CARDS_MAX
              ? current
              : [...current, entry],
        );
      },
      removeWanted: (scanId) =>
        setWanted((current) => current.filter((entry) => entry.scanId !== scanId)),
      clearWanted: () => setWanted([]),
      restoreWanted: (entries) =>
        setWanted((current) => [
          ...entries,
          ...current.filter((entry) => !entries.some((restored) => restored.scanId === entry.scanId)),
        ].slice(0, TRADE_OFFER_WANTED_CARDS_MAX)),
      replaceWanted: (entries) => setWanted(entries.slice(0, TRADE_OFFER_WANTED_CARDS_MAX)),
      offered,
      setOffered,
      addOffered: (option) => {
        if (offered.length >= TRADE_OFFER_OFFERED_CARDS_MAX) {
          toast.warning(t("tradeOffers.addCard.limitReached", { max: TRADE_OFFER_OFFERED_CARDS_MAX }));
          return false;
        }
        setOffered((current) => [
          ...current,
          { option, quantity: 1, condition: DEFAULT_CARD_CONDITION, isFoil: false },
        ]);
        return true;
      },
      removeOffered: (option) =>
        setOffered((current) =>
          current.filter((draft) => lookingForCardKey(draft.option) !== lookingForCardKey(option)),
        ),
      openComposer: onOpenComposer,
      keepWantedForSignIn: () => {
        if (draftLinkToken) saveTradeOfferDraft(draftLinkToken, { wanted, offered });
      },
    }),
    [wanted, offered, onOpenComposer, draftLinkToken, t],
  );

  return <TradeOfferContext value={isActive ? value : null}>{children}</TradeOfferContext>;
}
