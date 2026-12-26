import type { InPersonTradeQuoteRequest } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { billingQueryOptions } from "@/features/org/api/billing";
import { inPersonTradeQuoteQueryOptions } from "@/features/trade-offers/api/in-person-trades";
import { useActiveOrgId } from "@/hooks/use-org";
import type { InPersonTradeDraft } from "@/lib/interfaces/trade";

export function useInPersonTradeQuote({ given, received, receiveCollectionGuid }: InPersonTradeDraft) {
  const orgId = useActiveOrgId();
  const billing = useQuery(billingQueryOptions(orgId));
  const canChooseLanguage = billing.data?.featureFlags?.tradeCardLanguages === true;
  const quoteRequest = useMemo<InPersonTradeQuoteRequest>(
    () => ({
      givenScanIds: given.map((card) => card.scanId),
      ...(receiveCollectionGuid ? { receiveCollectionGuid } : {}),
      received: received.map((card) => ({
        cardId: card.cardId,
        quantity: card.quantity,
        condition: card.condition,
        isFoil: card.isFoil,
        ...(card.scannedLang ? { lang: card.scannedLang } : {}),
        ...(canChooseLanguage && card.language ? { language: card.language } : {}),
      })),
    }),
    [given, received, receiveCollectionGuid, canChooseLanguage],
  );
  const quote = useQuery(inPersonTradeQuoteQueryOptions(orgId, quoteRequest));
  return { quote, quoteRequest, canChooseLanguage };
}
