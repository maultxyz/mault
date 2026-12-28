import { ConfirmDialog } from "@/components/confirm-dialog";
import { MissingPrice } from "@/components/missing-price";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { UnsavedChangesGuardView } from "@/components/unsaved-changes-guard";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import { useCollections } from "@/features/collections/api/use-collections";
import { useOrg } from "@/features/companies/api/use-organization";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import {
  tradeOfferCounterQuoteQueryOptions,
  useSendTradeOfferCounter,
} from "@/features/trade-offers/api/trade-offer-counters";
import { InPersonGivenCardSearch } from "@/features/trade-offers/components/in-person-given-card-search";
import { InPersonReceivedCardSearch } from "@/features/trade-offers/components/in-person-received-card-search";
import { TradeOfferGuestBalance } from "@/features/trade-offers/components/trade-offer-guest-balance";
import { TradeOfferOfferedRow } from "@/features/trade-offers/components/trade-offer-offered-row";
import { TradeOfferPanel } from "@/features/trade-offers/components/trade-offer-panel";
import { toOfferedCardInput } from "@/features/trade-offers/lib/offered-card-input";
import { tradeOfferGuestLabel } from "@/features/trade-offers/lib/trade-offer-row-text";
import { usePriceSource } from "@/hooks/use-price-source";
import { receivedTradeOfferPath } from "@/lib/constants/trade-offers";
import type {
  InPersonGivenCardDraft,
  OfferedCardDraft,
  TradeOfferAcceptChoice,
  TradeOfferCounterFormProps,
} from "@/lib/interfaces/trade-offers";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  DEFAULT_CARD_CONDITION,
  PRICE_SOURCE_FIELDS,
  TRADE_OFFER_OFFERED_CARDS_MAX,
  TRADE_OFFER_WANTED_CARDS_MAX,
  buildTradeOfferCounterRequest,
  formatPrice,
  formatPriceInCurrency,
  inPersonTradeBalance,
  parseTradeOfferCashInput,
  tradeOfferAcceptMode,
  tradeOfferCounterFormSchema,
  tradeOfferCounterGivenCards,
  tradeOfferCounterReceivedCards,
  tradeOfferCounterRemovesWantedCardsWhenPicked,
  type InPersonTradeCashDirection,
  type TradeOfferCounterFormValues,
  type TradeOfferQuoteRequest,
} from "@magic-vault/shared";
import { IconArrowsExchange, IconLoader2, IconSend, IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { PrivateLockIcon } from "@/components/private-lock-icon";
import { PrivateName } from "@/components/private-name";

export function TradeOfferCounterForm({ offer }: TradeOfferCounterFormProps) {
  const { t } = useTranslation("common");
  const { t: tCards } = useTranslation("cards");
  const navigate = useNavigate();
  const formId = useId();
  const noteId = useId();
  const cashId = useId();
  const collectionSelectId = useId();
  const { activeOrg } = useOrg();
  const { collections } = useCollections();
  const { source: orgPriceSource } = usePriceSource();
  const guestName = tradeOfferGuestLabel(offer, t);
  const acceptMode = tradeOfferAcceptMode({
    tradePicksEnabled: useFeatureFlag("tradePicks"),
    hasBusinessTools: useHasBusinessTools(),
  });
  const [acceptChoice, setAcceptChoice] = useState<TradeOfferAcceptChoice>("pick");
  const [given, setGiven] = useState<InPersonGivenCardDraft[]>(() => tradeOfferCounterGivenCards(offer, tCards("foil")));
  const [received, setReceived] = useState<OfferedCardDraft[]>(() => tradeOfferCounterReceivedCards(offer));
  const offerGameKey = offer.offered[0]?.gameKey ?? offer.wanted[0]?.gameKey ?? null;
  const defaultSearchCollection =
    collections.find((collection) => collection.game?.key === offerGameKey) ?? collections[0] ?? null;
  const [chosenSearchCollectionGuid, setChosenSearchCollectionGuid] = useState<string | null>(null);
  const searchCollection =
    collections.find((collection) => collection.guid === chosenSearchCollectionGuid) ?? defaultSearchCollection;
  const startingCash = offer.offeredCash?.amount ?? null;
  const form = useForm<TradeOfferCounterFormValues>({
    resolver: zodResolver(tradeOfferCounterFormSchema),
    defaultValues: {
      note: "",
      cash: startingCash == null ? "" : startingCash.toFixed(2),
      cashDirection: "received",
    },
  });
  const { errors } = form.formState;
  const send = useSendTradeOfferCounter();
  const cashAmount = parseTradeOfferCashInput(form.watch("cash") ?? "");
  const cashDirection = form.watch("cashDirection");
  const quoteRequest = useMemo<TradeOfferQuoteRequest>(
    () => ({ wantedScanIds: given.map((card) => card.scanId), offered: received.map(toOfferedCardInput) }),
    [given, received],
  );
  const [startingRequestKey] = useState(() => JSON.stringify(quoteRequest));
  const quote = useQuery(tradeOfferCounterQuoteQueryOptions(activeOrg?.id, quoteRequest));
  const currentQuote = quote.isPlaceholderData ? undefined : quote.data;
  const priceSource = quote.data?.priceSource ?? orgPriceSource;
  const cashCurrency = PRICE_SOURCE_FIELDS[priceSource].currency;
  const hasContent = given.length > 0 || received.length > 0 || cashAmount != null;
  const balance =
    quote.data && hasContent
      ? inPersonTradeBalance(quote.data, cashAmount == null ? null : { amount: cashAmount, direction: cashDirection })
      : null;
  const rowPriceLabel = (price: number | null | undefined) =>
    price === undefined ? null : price == null ? <MissingPrice /> : formatPrice(price, priceSource);
  const receivedCount = received.reduce((sum, draft) => sum + draft.quantity, 0);
  const [confirmingValues, setConfirmingValues] = useState<TradeOfferCounterFormValues | null>(null);
  const [isSent, setIsSent] = useState(false);

  useEffect(() => {
    if (isSent) navigate(receivedTradeOfferPath(offer.guid));
  }, [isSent, navigate, offer.guid]);

  const announceCardLimit = (limit: number) =>
    toast.error(t("tradeOffers.inPerson.cardLimitReached", { count: limit }));

  const sendCounter = async (values: TradeOfferCounterFormValues) => {
    try {
      await send.mutateAsync({
        guid: offer.guid,
        request: buildTradeOfferCounterRequest({
          ...values,
          quote: quoteRequest,
          removeWantedCardsWhenPicked: tradeOfferCounterRemovesWantedCardsWhenPicked(acceptMode, acceptChoice),
          pickName: t("tradeOffers.pickName", { name: guestName }),
        }),
      });
      toast.success(t("tradeOffers.counter.sent", { name: guestName }));
      setConfirmingValues(null);
      setIsSent(true);
    } catch (error) {
      setConfirmingValues(null);
      toast.error(error instanceof Error && error.message ? error.message : t("tradeOffers.counter.sendFailed"));
    }
  };
  const submit = form.handleSubmit((values) => setConfirmingValues(values));
  const confirmSummary = [
    t("tradeOffers.inPerson.confirmCards", { give: given.length, get: receivedCount }),
    ...(cashAmount != null
      ? [
          t(
            cashDirection === "received"
              ? "tradeOffers.inPerson.confirmCashReceived"
              : "tradeOffers.inPerson.confirmCashGiven",
            { amount: formatPriceInCurrency(cashAmount, cashCurrency) },
          ),
        ]
      : []),
    t("tradeOffers.counter.confirmDescription", { name: guestName }),
  ].join(" ");

  return (
    <form id={formId} onSubmit={submit} className="flex min-h-full flex-col">
      <UnsavedChangesGuardView
        isDirty={!isSent && (form.formState.isDirty || JSON.stringify(quoteRequest) !== startingRequestKey)}
      />
      <ConfirmDialog
        open={confirmingValues !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmingValues(null);
        }}
        title={t("tradeOffers.counter.confirmTitle")}
        description={confirmSummary}
        confirmLabel={t("tradeOffers.counter.send")}
        cancelLabel={t("actions.cancel")}
        isPending={send.isPending}
        onConfirm={() => {
          if (confirmingValues) void sendCounter(confirmingValues);
        }}
      />
      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 p-4 md:gap-2 md:px-3 md:py-2">
        <div className="grid items-stretch gap-5 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-1.5">
          <TradeOfferPanel
            step={1}
            headingId={`${formId}-give`}
            title={t("tradeOffers.inPerson.giveTitle", { count: given.length })}
            description={t("tradeOffers.inPerson.giveDescription")}
          >
            <InPersonGivenCardSearch
              selectedScanIds={given.map((card) => card.scanId)}
              onAdd={(card) => {
                if (given.length >= TRADE_OFFER_WANTED_CARDS_MAX) {
                  announceCardLimit(TRADE_OFFER_WANTED_CARDS_MAX);
                  return;
                }
                setGiven((current) => [...current, card]);
              }}
            />
            {given.length === 0 ? (
              <p className="rounded-lg bg-foreground/6 p-4 text-center text-xs text-foreground/70">
                {t("tradeOffers.inPerson.giveEmpty")}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {given.map((card, index) => {
                  const priceLabel = rowPriceLabel(currentQuote?.wantedPrices[index]);
                  return (
                    <li key={card.scanId} className="flex items-center gap-2.5 p-2">
                      <img
                        src={card.imageUrl ?? ""}
                        alt=""
                        className="aspect-[2.5/3.5] w-10 shrink-0 rounded-sm bg-muted object-cover"
                      />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-control font-medium">{card.name}</span>
                        <span className="truncate text-xs text-foreground/70">{card.subtitle}</span>
                      </div>
                      {priceLabel != null && (
                        <span className="shrink-0 text-control font-medium tabular-nums">{priceLabel}</span>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("a11y.removeItem", { name: card.name })}
                        onClick={() => setGiven((current) => current.filter((item) => item.scanId !== card.scanId))}
                      >
                        <IconTrash />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
          </TradeOfferPanel>

          <div className="flex items-center justify-center max-md:hidden" aria-hidden>
            <span className="flex size-8 items-center justify-center rounded-full bg-card">
              <IconArrowsExchange className="size-4 text-foreground/70" />
            </span>
          </div>

          <TradeOfferPanel
            step={2}
            headingId={`${formId}-get`}
            title={t("tradeOffers.inPerson.getTitle", { count: receivedCount })}
            description={t("tradeOffers.counter.getDescription", { name: guestName })}
          >
            <Field>
              <FieldLabel htmlFor={collectionSelectId}>{t("tradeOffers.counter.searchCollection")}</FieldLabel>
              <Select
                value={searchCollection?.guid ?? ""}
                onValueChange={(next) => setChosenSearchCollectionGuid(String(next ?? ""))}
              >
                <SelectTrigger id={collectionSelectId} className="w-full">
                  <SelectValue placeholder={t("tradeOffers.inPerson.receiveCollectionPlaceholder")}>
                    {searchCollection ? (
                      <PrivateName name={searchCollection.name} isPrivate={searchCollection.isPrivate} />
                    ) : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {collections.map((collection) => (
                    <SelectItem key={collection.guid} value={collection.guid}>
                      {collection.name}
                      <PrivateLockIcon isPrivate={collection.isPrivate} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            {searchCollection && (
              <InPersonReceivedCardSearch
                collectionGuid={searchCollection.guid}
                gameKey={searchCollection.game?.key ?? ""}
                onAdd={(option) => {
                  if (received.length >= TRADE_OFFER_OFFERED_CARDS_MAX) {
                    announceCardLimit(TRADE_OFFER_OFFERED_CARDS_MAX);
                    return;
                  }
                  setReceived((current) => [
                    ...current,
                    { option, quantity: 1, condition: DEFAULT_CARD_CONDITION, isFoil: false },
                  ]);
                }}
              />
            )}
            {received.length === 0 ? (
              <p className="rounded-lg bg-foreground/6 p-4 text-center text-xs text-foreground/70">
                {t("tradeOffers.counter.getEmpty", { name: guestName })}
              </p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {received.map((draft, index) => (
                  <TradeOfferOfferedRow
                    key={`${draft.option.gameKey}-${draft.option.lang}-${draft.option.cardId}-${index}`}
                    draft={draft}
                    priceLabel={rowPriceLabel(currentQuote?.offeredPrices[index])}
                    onChange={(next) =>
                      setReceived((current) => current.map((item, itemIndex) => (itemIndex === index ? next : item)))
                    }
                    onRemove={() => setReceived((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  />
                ))}
              </ul>
            )}
          </TradeOfferPanel>
        </div>

        <TradeOfferPanel
          step={3}
          headingId={`${formId}-terms`}
          title={t("tradeOffers.counter.termsTitle")}
          description={t("tradeOffers.counter.termsDescription", { name: guestName })}
        >
          <div className="flex flex-wrap items-end gap-1.5 max-md:flex-col max-md:items-stretch max-md:gap-3">
            <Controller
              name="cashDirection"
              control={form.control}
              render={({ field }) => (
                <ResponsiveSegmented<InPersonTradeCashDirection>
                  label={t("tradeOffers.inPerson.cashDirection")}
                  value={field.value}
                  onChange={field.onChange}
                  items={[
                    { key: "received", label: t("tradeOffers.inPerson.cashReceived") },
                    { key: "given", label: t("tradeOffers.inPerson.cashGiven") },
                  ]}
                />
              )}
            />
            <Field data-invalid={!!errors.cash} className="md:w-40">
              <FieldLabel htmlFor={cashId}>{tCards("tradeOffers.cashLabel", { currency: cashCurrency })}</FieldLabel>
              <Input id={cashId} inputMode="decimal" autoComplete="off" placeholder="0.00" {...form.register("cash")} />
              <FieldError errors={[errors.cash]} />
            </Field>
          </div>
          <Field data-invalid={!!errors.note}>
            <FieldLabel htmlFor={noteId}>{t("tradeOffers.counter.noteLabel", { name: guestName })}</FieldLabel>
            <Textarea id={noteId} rows={2} {...form.register("note")} />
            <FieldError errors={[errors.note]} />
          </Field>
          {acceptMode === "askForPick" && (
            <ResponsiveSegmented<TradeOfferAcceptChoice>
              label={t("tradeOffers.counter.whenAccepted")}
              value={acceptChoice}
              onChange={setAcceptChoice}
              items={[
                { key: "pick", label: t("tradeOffers.acceptPickYes") },
                { key: "removeNow", label: t("tradeOffers.acceptPickNo") },
              ]}
            />
          )}
        </TradeOfferPanel>
      </div>

      <div className="sticky bottom-0 border-t bg-background/80 backdrop-blur-2xl">
        {balance && (
          <div className="mx-auto w-full max-w-5xl px-4 pt-3 md:px-3 md:pt-2">
            <TradeOfferGuestBalance
              balance={balance}
              priceSource={priceSource}
              isUpdating={quote.isPlaceholderData || quote.isFetching}
            />
          </div>
        )}
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 max-md:flex-col max-md:items-stretch md:px-3 md:py-2">
          <p role="status" className="text-control">
            {hasContent ? t("tradeOffers.counter.readyHint", { name: guestName }) : t("tradeOffers.counter.emptyHint")}
          </p>
          <Button type="submit" disabled={!hasContent || send.isPending}>
            {send.isPending ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconSend />}
            {t("tradeOffers.counter.send")}
          </Button>
        </div>
      </div>
    </form>
  );
}
