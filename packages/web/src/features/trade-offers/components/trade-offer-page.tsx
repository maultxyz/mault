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
import { PublicComposerEmpty } from "@/features/public-cards/components/public-composer-empty";
import { PublicComposerHeader } from "@/features/public-cards/components/public-composer-header";
import { useIsMobile } from "@/hooks/use-is-mobile";
import {
  PUBLIC_COMPOSER_CLASS,
  PUBLIC_COMPOSER_SUBMIT_BAR_CLASS,
} from "@/lib/constants/public-cards";
import {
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
  IconLoader2,
  IconPlus,
  IconSearch,
  IconSend,
} from "@tabler/icons-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useMemo, useState, type SetStateAction } from "react";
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
  pageEnd,
}: TradeOfferPageProps) {
  const { t } = useTranslation("cards");
  const queryClient = useQueryClient();
  const tradeOffer = useTradeOfferContext();
  const { mustLogIn, promptGuestToLogIn } = useGuestAccount(
    "tradeOffers",
    link.requiresGuestAccount,
  );
  const isMobile = useIsMobile();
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

  const cashInput = form.watch("offeredCash") ?? "";
  const canEmptyOffer =
    !isSending && (wanted.length > 0 || offered.length > 0 || cashInput !== "");
  const emptyOffer = () => {
    if (!tradeOffer) return;
    tradeOffer.clearWanted();
    setOffered([]);
    form.setValue("offeredCash", "", { shouldValidate: true });
    toast.success(t("tradeOffers.offerEmptied"), {
      action: {
        label: t("undo"),
        onClick: () => {
          tradeOffer.restoreWanted(wanted);
          setOffered((current) =>
            [...offered, ...current].slice(0, TRADE_OFFER_OFFERED_CARDS_MAX),
          );
          form.setValue("offeredCash", cashInput);
        },
      },
    });
  };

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

  const submitBlock = (
    <>
      <p role="status" className="text-control">
        {mustLogIn
          ? t("tradeOffers.account.logInRequiredHint")
          : isReady
            ? summary
            : t("tradeOffers.needGet")}
      </p>
      <Button type="submit" size="lg" disabled={!isReady || mustLogIn || isBusy}>
        {isBusy ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconSend />}
        {t("tradeOffers.send")}
      </Button>
    </>
  );

  return (
    <form id={formId} onSubmit={submit} className="flex min-h-full flex-col">
      <div className={PUBLIC_COMPOSER_CLASS}>
        <PublicComposerHeader
          title={t("tradeOffers.title")}
          description={t("tradeOffers.pageDescription", { source: sourceName })}
          isVisible={isVisible}
          onBack={onBack}
          emptyLabel={t("tradeOffers.emptyOffer")}
          onEmpty={canEmptyOffer ? emptyOffer : null}
        />

        <div className="grid gap-4 md:grid-cols-2 md:items-start md:gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,19rem)]">
          <TradeOfferPanel
            headingId={`${formId}-get`}
            title={t("tradeOffers.getTitle", { count: wanted.length })}
            description={t("tradeOffers.getDescription", { source: sourceName })}
          >
            {wanted.length === 0 ? (
              <PublicComposerEmpty
                message={t("tradeOffers.getEmpty")}
                actionLabel={t("tradeOffers.browseCards")}
                onAction={onBack}
              />
            ) : (
              <>
                <ul className="flex flex-col divide-y divide-border border-y">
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
            headingId={`${formId}-give`}
            title={t("tradeOffers.giveTitle", { count: offeredCount })}
            description={t("tradeOffers.giveDescription")}
          >
            {offered.length > 0 && (
              <ul className="flex flex-col divide-y divide-border border-y">
                {offered.map((draft, index) => (
                  <TradeOfferOfferedRow
                    key={`${draft.option.gameKey}-${draft.option.cardId}-${index}`}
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
            <div className="flex flex-col gap-1.5">
              <Button
                type="button"
                variant="outline"
                className="self-start"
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
            <Field data-invalid={!!errors.offeredCash}>
              <FieldLabel htmlFor={cashId}>
                {t("tradeOffers.giveCash.title", { currency: cashCurrency })}
              </FieldLabel>
              <Input
                id={cashId}
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                aria-describedby={cashHintId}
                {...form.register("offeredCash")}
              />
              <FieldDescription id={cashHintId} className="text-xs">
                {t("tradeOffers.cashHint")}
              </FieldDescription>
              <FieldError errors={[errors.offeredCash]} />
            </Field>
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

          <TradeOfferPanel
            className="md:col-span-2 lg:sticky lg:top-3 lg:col-span-1"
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
            <GuestAccountNotice
              kind="tradeOffers"
              isAccountRequired={link.requiresGuestAccount}
              onBeforeSignIn={keepDraftForSignIn}
            />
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
            {!isMobile && <div className="flex flex-col gap-2 border-t pt-3">{submitBlock}</div>}
          </TradeOfferPanel>
        </div>

        <GuestTradeOfferList link={link} />
        {pageEnd}
      </div>
      {isMobile && <div className={PUBLIC_COMPOSER_SUBMIT_BAR_CLASS}>{submitBlock}</div>}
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
