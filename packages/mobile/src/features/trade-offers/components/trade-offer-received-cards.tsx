import { tradeOfferOfferedCardCount } from "@magic-vault/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo } from "react-native";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { Callout } from "@/components/ui/callout";
import { OptionSheet } from "@/components/ui/option-sheet";
import { SelectField } from "@/components/ui/select-field";
import { Surface } from "@/components/ui/surface";
import { invalidateCollectionCards } from "@/features/collections/api/collection-cards";
import { collectionsQueryOptions } from "@/features/collections/api/collections";
import { billingQueryOptions } from "@/features/org/api/billing";
import { addTradeOfferOfferedCards } from "@/features/trade-offers/api/trade-offers";
import { useActiveOrgId } from "@/hooks/use-org";
import { SPACING } from "@/lib/constants/theme";
import { TRADE_OFFERS_QUERY_KEY } from "@/lib/constants/trade-offers";
import type { TradeOfferReceivedCardsProps } from "@/lib/interfaces/trade-offers";
import { privateTitleIcon } from "@/lib/private-title-icon";

export function TradeOfferReceivedCards({ offer }: TradeOfferReceivedCardsProps) {
  const { t } = useTranslation();
  const orgId = useActiveOrgId();
  const queryClient = useQueryClient();
  const billing = useQuery(billingQueryOptions(orgId));
  const collections = useQuery(collectionsQueryOptions(orgId));
  const [chosenGuid, setChosenGuid] = useState<string | null>(null);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const receivedCount = tradeOfferOfferedCardCount(offer);
  const matchingCollections = (collections.data ?? []).filter((collection) =>
    offer.offered.some((card) => card.gameKey === collection.game?.key),
  );
  const chosen =
    matchingCollections.find((collection) => collection.guid === chosenGuid) ??
    matchingCollections.find((collection) => collection.name === offer.sourceName) ??
    matchingCollections[0];
  const addCards = useMutation({
    mutationFn: (collectionGuid: string) => addTradeOfferOfferedCards(offer.guid, collectionGuid),
    onSuccess: ({ addedCount }, collectionGuid) => {
      AccessibilityInfo.announceForAccessibility(t("tradeOffers.received.added", { count: addedCount }));
      invalidateCollectionCards(queryClient, collectionGuid);
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void queryClient.invalidateQueries({ queryKey: [TRADE_OFFERS_QUERY_KEY] });
    },
  });

  if (addCards.isSuccess) {
    return <Callout tone="success" title={t("tradeOffers.received.added", { count: addCards.data.addedCount })} />;
  }
  if (
    billing.data?.featureFlags?.tradeReceivedCards !== true ||
    offer.status !== "accepted" ||
    offer.linkKind === "inPerson" ||
    offer.offeredCardsAddedAt !== null ||
    receivedCount === 0 ||
    !collections.data
  ) {
    return null;
  }

  return (
    <Surface style={{ gap: SPACING.md }}>
      <AppText weight="semibold" accessibilityRole="header">
        {t("tradeOffers.received.title", { count: receivedCount })}
      </AppText>
      <AppText size="sm" tone="secondary">
        {chosen ? t("tradeOffers.received.description") : t("tradeOffers.received.noCollection")}
      </AppText>
      {addCards.isError ? (
        <Callout tone="destructive" title={t("tradeOffers.received.failed")} error={addCards.error} />
      ) : null}
      {chosen ? (
        <>
          <SelectField
            label={t("tradeOffers.received.collection")}
            value={chosen.name}
            placeholder={t("tradeOffers.received.collection")}
            disabled={addCards.isPending || matchingCollections.length === 1}
            onPress={() => setIsPickerOpen(true)}
          />
          <Button
            icon="plus"
            label={t("tradeOffers.received.add", { count: receivedCount })}
            loading={addCards.isPending}
            onPress={() => addCards.mutate(chosen.guid)}
          />
        </>
      ) : null}
      <OptionSheet
        visible={isPickerOpen}
        title={t("tradeOffers.received.collection")}
        options={matchingCollections.map((collection) => ({
          value: collection.guid,
          label: collection.name,
          titleIcon: privateTitleIcon(collection, t),
        }))}
        selected={chosen ? [chosen.guid] : []}
        onSelect={(collectionGuid) => {
          setChosenGuid(collectionGuid);
          setIsPickerOpen(false);
        }}
        onClose={() => setIsPickerOpen(false)}
      />
    </Surface>
  );
}
