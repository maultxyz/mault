import { useAccountGuestDetails } from "@/features/public-cards/api/use-account-guest-details";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MissingPrice } from "@/components/missing-price";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  rememberGuestName,
  rememberedGuestName,
} from "@/features/trade-offers/lib/guest-identity";
import {
  publicTradeOffersKeys,
  submitTradeOffer,
  tradeOfferQuoteQueryOptions,
} from "@/features/trade-offers/api/public-trade-offers";
import { GuestTradeOfferList } from "@/features/trade-offers/components/guest-trade-offer-list";
import { GuestAccountNotice } from "@/features/public-cards/components/guest-account-notice";
import { useGuestAccount } from "@/features/public-cards/api/use-guest-account";
import { PublicCartCard } from "@/features/public-cards/components/public-cart-card";
import {
  clearTradeOfferDraft,
  readTradeOfferDraft,
  saveTradeOfferDraft,
} from "@/features/trade-offers/lib/trade-offer-draft-storage";
import { tradeLinkLookingForSource } from "@/features/looking-for-list/api/looking-for-list";
import { LookingForOfferSuggestions } from "@/features/looking-for-list/components/looking-for-offer-suggestions";
import { TradeOfferAddCardDialog } from "@/features/trade-offers/components/trade-offer-add-card-dialog";
import { TradeOfferOfferedRow } from "@/features/trade-offers/components/trade-offer-offered-row";
import { TradeOfferGuestBalance } from "@/features/trade-offers/components/trade-offer-guest-balance";
import { TradeOfferPanel } from "@/features/trade-offers/components/trade-offer-panel";
import { toOfferedCardInput } from "@/features/trade-offers/lib/offered-card-input";
import type { OfferedCardDraft, TradeOfferPageProps } from "@/lib/interfaces/trade-offers";
import { toast } from "@/lib/toast";
import { useTradeOfferContext } from "@/lib/trade-offer-context";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  TRADE_OFFER_OFFERED_CARDS_MAX,
  formatPrice,
  formatPriceInCurrency,
  parseTradeOfferCashInput,
  tradeOfferFormSchemaFor,
  tradeOfferGuestBalance,
  type TradeOfferFormValues,
  type TradeOfferQuoteRequest,
} from "@magic-vault/shared";
import {
  IconArrowLeft,
  IconCards,
  IconCash,
  IconLoader2,
  IconPlus,
  IconSearch,
  IconSend,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useMemo, useRef, useState, type SetStateAction } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

export function TradeOfferPage({
  link,
  sourceName,
  defaultGameKey,
  cashCurrency,
  priceSource,
  showsPrices,
  isVisible,
  onBack,
  onOpenLookingFor,
}: TradeOfferPageProps) {
  const { t } = useTranslation("cards");
  const queryClient = useQueryClient();
  const tradeOffer = useTradeOfferContext();
  const { mustLogIn, promptGuestToLogIn } = useGuestAccount(
    "tradeOffers",
    link.requiresGuestAccount,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (isVisible) headingRef.current?.focus();
  }, [isVisible]);
  const wanted = useMemo(() => tradeOffer?.wanted ?? [], [tradeOffer?.wanted]);
  const offered = useMemo(() => tradeOffer?.offered ?? [], [tradeOffer?.offered]);
  const setOffered = (update: SetStateAction<OfferedCardDraft[]>) => tradeOffer?.setOffered(update);
  const formId = useId();
  const nameId = useId();
  const contactId = useId();
  const noteId = useId();
  const cashId = useId();
  const cashHintId = useId();
  const [restoredDraft] = useState(() => readTradeOfferDraft(link.draftKey));
  useEffect(() => clearTradeOfferDraft(link.draftKey), [link.draftKey]);
  const form = useForm<TradeOfferFormValues>({
    resolver: zodResolver(tradeOfferFormSchemaFor(link.requiresGuestContact)),
    defaultValues: {
      guestName: rememberedGuestName(),
      guestContact: "",
      guestNote: "",
      offeredCash: "",
      ...restoredDraft?.values,
    },
  });
  useAccountGuestDetails(form);
  const keepDraftForSignIn = () =>
    saveTradeOfferDraft(link.draftKey, { wanted, offered, values: form.getValues() });
  const { errors, isSubmitting } = form.formState;
  const lookingForSource = useMemo(() => tradeLinkLookingForSource(link), [link]);
  const [isAddCardOpen, setIsAddCardOpen] = useState(false);
  const canAddOfferedCard = offered.length < TRADE_OFFER_OFFERED_CARDS_MAX;
  const addOfferedDraft = (draft: OfferedCardDraft) =>
    setOffered((current) => (current.length >= TRADE_OFFER_OFFERED_CARDS_MAX ? current : [...current, draft]));
  const offeredCount = offered.reduce((sum, draft) => sum + draft.quantity, 0);
  const offeredCash = parseTradeOfferCashInput(form.watch("offeredCash") ?? "");
  const isReady = wanted.length > 0;
  const quoteRequest = useMemo<TradeOfferQuoteRequest>(
    () => ({
      wantedScanIds: wanted.map((entry) => entry.scanId),
      offered: offered.map(toOfferedCardInput),
    }),
    [wanted, offered],
  );
  const quote = useQuery(tradeOfferQuoteQueryOptions(link, quoteRequest, showsPrices));
  const currentQuote = quote.isPlaceholderData ? undefined : quote.data;
  const balance =
    showsPrices && quote.data && (wanted.length > 0 || offered.length > 0)
      ? tradeOfferGuestBalance(quote.data, offeredCash)
      : null;
  const rowPriceLabel = (price: number | null | undefined) =>
    price === undefined ? null : price == null ? <MissingPrice /> : formatPrice(price, priceSource);
  const summary =
    offered.length === 0 && offeredCash == null
      ? t("tradeOffers.summaryNothing", { get: wanted.length })
      : offeredCash == null
        ? t("tradeOffers.summary", { get: wanted.length, give: offeredCount })
        : t("tradeOffers.summaryWithCash", {
            get: wanted.length,
            give: offeredCount,
            cash: formatPriceInCurrency(offeredCash, cashCurrency),
          });

  const givesNothing = offered.length === 0 && offeredCash == null;
  const [pendingEmptyOffer, setPendingEmptyOffer] = useState<TradeOfferFormValues | null>(null);
  const [isSending, setIsSending] = useState(false);

  const send = async ({ offeredCash: offeredCashInput, ...values }: TradeOfferFormValues) => {
    if (!isReady || mustLogIn) return;
    const offeredCashAmount = parseTradeOfferCashInput(offeredCashInput);
    setIsSending(true);
    try {
      await submitTradeOffer(link, {
        ...values,
        ...(offeredCashAmount != null ? { offeredCashAmount } : {}),
        ...quoteRequest,
      });
      rememberGuestName(values.guestName);
      setOffered([]);
      form.reset({ ...values, guestNote: "", offeredCash: "" });
      void queryClient.invalidateQueries({ queryKey: publicTradeOffersKeys.mine(link) });
      toast.success(t("tradeOffers.sent"));
      tradeOffer?.clearWanted();
      promptGuestToLogIn();
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : t("tradeOffers.sendFailed"));
    } finally {
      setIsSending(false);
      setPendingEmptyOffer(null);
    }
  };

  const submit = form.handleSubmit(async (values) => {
    if (!isReady || mustLogIn) return;
    if (givesNothing) {
      setPendingEmptyOffer(values);
      return;
    }
    await send(values);
  });
  const isBusy = isSubmitting || isSending;

  return (
    <form id={formId} onSubmit={submit} className="flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 md:gap-2 p-4 md:px-3 md:py-2">
        <Button type="button" variant="ghost" className="self-start" onClick={onBack}>
          <IconArrowLeft />
          {t("publicBrowse.backToCards")}
        </Button>
        <div className="flex flex-col gap-1">
          <h2 ref={headingRef} tabIndex={-1} className="font-heading text-base font-semibold outline-none">
            {t("tradeOffers.title")}
          </h2>
          <p className="text-sm text-foreground/70">
            {t("tradeOffers.pageDescription", { source: sourceName })}
          </p>
        </div>

        <GuestAccountNotice
          kind="tradeOffers"
          isAccountRequired={link.requiresGuestAccount}
          onBeforeSignIn={keepDraftForSignIn}
        />

        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start md:gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
          <div className="flex min-w-0 flex-col gap-5 md:gap-2">
            <TradeOfferPanel
              step={1}
              headingId={`${formId}-get`}
              title={t("tradeOffers.getTitle", { count: wanted.length })}
              description={t("tradeOffers.getDescription", { source: sourceName })}
            >
              {wanted.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-foreground/6 p-6 text-center">
                  <IconCards className="size-5 text-foreground/70" aria-hidden />
                  <p className="text-xs text-foreground/70">{t("tradeOffers.getEmpty")}</p>
                  <Button type="button" variant="outline" onClick={onBack}>
                    {t("tradeOffers.browseCards")}
                  </Button>
                </div>
              ) : (
                <>
                  <ul className="flex flex-col gap-2">
                    {wanted.map((entry, index) => (
                      <PublicCartCard
                        key={entry.scanId}
                        entry={entry}
                        priceLabel={rowPriceLabel(currentQuote?.wantedPrices[index])}
                        onRemove={() => tradeOffer?.removeWanted(entry.scanId)}
                      />
                    ))}
                  </ul>
                  <Button type="button" variant="outline" className="self-start" onClick={onBack}>
                    <IconPlus />
                    {t("tradeOffers.addMoreCards")}
                  </Button>
                </>
              )}
            </TradeOfferPanel>

            <TradeOfferPanel
              step={2}
              headingId={`${formId}-give`}
              title={t("tradeOffers.giveTitle", { count: offeredCount })}
              description={t("tradeOffers.giveDescription")}
            >
              {offered.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {offered.map((draft, index) => (
                    <TradeOfferOfferedRow
                      key={`${draft.option.gameKey}-${draft.option.cardId}-${index}`}
                      layout="cart"
                      draft={draft}
                      priceLabel={rowPriceLabel(currentQuote?.offeredPrices[index])}
                      onChange={(next) =>
                        setOffered((current) =>
                          current.map((item, itemIndex) => (itemIndex === index ? next : item)),
                        )
                      }
                      onRemove={() =>
                        setOffered((current) => current.filter((_, itemIndex) => itemIndex !== index))
                      }
                    />
                  ))}
                </ul>
              )}
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-2.5">
                <div className="flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <IconCards aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
                    <div className="flex min-w-0 flex-col">
                      <h4 className="text-control font-medium">{t("tradeOffers.giveCards.title")}</h4>
                      <p className="text-xs text-foreground/70">{t("tradeOffers.giveCards.description")}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-auto"
                    disabled={!canAddOfferedCard}
                    onClick={() => setIsAddCardOpen(true)}
                  >
                    <IconSearch />
                    {offered.length === 0 ? t("tradeOffers.giveCards.pick") : t("tradeOffers.giveCards.pickAnother")}
                  </Button>
                  {!canAddOfferedCard && (
                    <p className="text-xs text-foreground/70">
                      {t("tradeOffers.addCard.limitReached", { max: TRADE_OFFER_OFFERED_CARDS_MAX })}
                    </p>
                  )}
                </div>
                <span
                  aria-hidden
                  className="flex items-center gap-2 text-xs font-medium tracking-wide text-foreground/70 uppercase before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border sm:flex-col sm:before:h-auto sm:before:w-px sm:after:h-auto sm:after:w-px"
                >
                  {offered.length === 0 && offeredCash == null ? t("tradeOffers.giveOr") : t("tradeOffers.giveAnd")}
                </span>
                <Field
                  data-invalid={!!errors.offeredCash}
                  className="flex flex-col gap-2"
                >
                  <div className="flex items-start gap-2">
                    <IconCash aria-hidden className="mt-0.5 size-4 shrink-0 text-foreground/70" />
                    <div className="flex min-w-0 flex-col">
                      <FieldLabel htmlFor={cashId} className="text-control font-medium">
                        {t("tradeOffers.giveCash.title", { currency: cashCurrency })}
                      </FieldLabel>
                      <FieldDescription id={cashHintId} className="text-xs">
                        {t("tradeOffers.cashHint")}
                      </FieldDescription>
                    </div>
                  </div>
                  <Input
                    id={cashId}
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="0.00"
                    className="mt-auto"
                    aria-describedby={cashHintId}
                    {...form.register("offeredCash")}
                  />
                  <FieldError errors={[errors.offeredCash]} />
                </Field>
              </div>
              <LookingForOfferSuggestions
                source={lookingForSource}
                offeredCards={offered.map((draft) => draft.option)}
                canAddMore={canAddOfferedCard}
                onAdd={(option) => tradeOffer?.addOffered(option)}
                onOpenFullList={onOpenLookingFor}
              />
              <TradeOfferAddCardDialog
                link={link}
                defaultGameKey={defaultGameKey}
                open={isAddCardOpen}
                onOpenChange={setIsAddCardOpen}
                onAdd={addOfferedDraft}
              />
            </TradeOfferPanel>
          </div>

          <TradeOfferPanel
            className="md:sticky md:top-2"
            step={3}
            headingId={`${formId}-send`}
            title={t("tradeOffers.sendTitle")}
            description={t("tradeOffers.sendDescription", { source: sourceName })}
          >
            {balance && (
              <TradeOfferGuestBalance
                balance={balance}
                priceSource={priceSource}
                isUpdating={quote.isPlaceholderData || quote.isFetching}
              />
            )}
            <Field data-invalid={!!errors.guestName}>
              <FieldLabel htmlFor={nameId}>{t("tradeOffers.nameLabel")}</FieldLabel>
              <Input id={nameId} autoComplete="name" {...form.register("guestName")} />
              <FieldError errors={[errors.guestName]} />
            </Field>
            <Field data-invalid={!!errors.guestContact}>
              <FieldLabel htmlFor={contactId}>
                {link.requiresGuestContact
                  ? t("tradeOffers.contactLabel")
                  : t("tradeOffers.contactLabelOptional")}
              </FieldLabel>
              <Input
                id={contactId}
                placeholder={t("tradeOffers.contactPlaceholder")}
                {...form.register("guestContact")}
              />
              <FieldError errors={[errors.guestContact]} />
            </Field>
            <Field data-invalid={!!errors.guestNote}>
              <FieldLabel htmlFor={noteId}>{t("tradeOffers.noteLabel")}</FieldLabel>
              <Textarea id={noteId} rows={2} {...form.register("guestNote")} />
              <FieldError errors={[errors.guestNote]} />
            </Field>
            <div className="flex flex-col gap-2 border-t pt-3 md:pt-2">
              <p role="status" className="text-control">
                {mustLogIn
                  ? t("tradeOffers.account.logInRequiredHint")
                  : isReady
                    ? summary
                    : t("tradeOffers.needGet")}
              </p>
              <Button type="submit" disabled={!isReady || mustLogIn || isBusy}>
                {isBusy ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconSend />}
                {t("tradeOffers.send")}
              </Button>
            </div>
          </TradeOfferPanel>
        </div>

        <GuestTradeOfferList link={link} />
      </div>
      <ConfirmDialog
        open={pendingEmptyOffer !== null}
        onOpenChange={(open) => {
          if (!open && !isSending) setPendingEmptyOffer(null);
        }}
        title={t("tradeOffers.nothingInReturn.title")}
        description={t("tradeOffers.nothingInReturn.description", { count: wanted.length, source: sourceName })}
        confirmLabel={t("tradeOffers.nothingInReturn.confirm")}
        cancelLabel={t("tradeOffers.nothingInReturn.cancel")}
        isPending={isSending}
        onConfirm={() => {
          if (pendingEmptyOffer) void send(pendingEmptyOffer);
        }}
      />
    </form>
  );
}
