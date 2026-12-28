import { Callout } from "@/components/callout";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCollections } from "@/features/collections/api/use-collections";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useAddTradeOfferOfferedCards } from "@/features/trade-offers/api/trade-offers";
import type { TradeOfferReceivedCardsProps } from "@/lib/interfaces/trade-offers";
import { IconInbox, IconLoader2 } from "@tabler/icons-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

export function TradeOfferReceivedCards({ offer }: TradeOfferReceivedCardsProps) {
  const { t } = useTranslation("common");
  const selectId = useId();
  const isEnabled = useFeatureFlag("tradeReceivedCards");
  const { collections } = useCollections();
  const addCards = useAddTradeOfferOfferedCards();
  const receivedCount = offer.offered.reduce((total, card) => total + card.quantity, 0);
  const matchingCollections = collections.filter((collection) =>
    offer.offered.some((card) => card.gameKey === collection.game?.key),
  );
  const defaultGuid =
    matchingCollections.find((collection) => collection.name === offer.sourceName)?.guid ??
    matchingCollections[0]?.guid ??
    "";
  const [chosenGuid, setChosenGuid] = useState<string | null>(null);
  const collectionGuid = chosenGuid ?? defaultGuid;
  const chosen = matchingCollections.find((collection) => collection.guid === collectionGuid);

  if (
    !isEnabled ||
    offer.status !== "accepted" ||
    offer.linkKind === "inPerson" ||
    offer.offeredCardsAddedAt !== null ||
    receivedCount === 0
  ) {
    return null;
  }

  return (
    <Callout variant="info" icon={IconInbox} title={t("tradeOffers.received.title", { count: receivedCount })}>
      {matchingCollections.length === 0 ? (
        <p>{t("tradeOffers.received.noCollection")}</p>
      ) : (
        <div className="mt-1 flex flex-col gap-2">
          <p>{t("tradeOffers.received.description")}</p>
          <div className="flex flex-wrap items-end gap-1.5">
            <Field className="min-w-48 flex-1">
              <FieldLabel htmlFor={selectId}>{t("tradeOffers.received.collection")}</FieldLabel>
              <Select
                value={collectionGuid}
                onValueChange={(value) => setChosenGuid(String(value ?? ""))}
              >
                <SelectTrigger id={selectId}>
                  <SelectValue>
                    {chosen ? <PrivateName name={chosen.name} isPrivate={chosen.isPrivate} /> : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {matchingCollections.map((collection) => (
                    <SelectItem key={collection.guid} value={collection.guid}>
                      {collection.name}
                      <PrivateLockIcon isPrivate={collection.isPrivate} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Button
              disabled={!collectionGuid || addCards.isPending}
              onClick={() => addCards.mutate({ guid: offer.guid, collectionGuid })}
            >
              {addCards.isPending && (
                <IconLoader2 className="animate-spin motion-reduce:animate-none" />
              )}
              {t("tradeOffers.received.add", { count: receivedCount })}
            </Button>
          </div>
        </div>
      )}
    </Callout>
  );
}
