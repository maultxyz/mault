import { useAccountGuestDetails } from "@/features/public-cards/api/use-account-guest-details";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  publicCardReservationsKey,
  reserveCards,
} from "@/features/card-reservations/api/public-card-reservations";
import { GuestCardReservationList } from "@/features/card-reservations/components/guest-card-reservation-list";
import { ReservationPolicy } from "@/features/card-reservations/components/reservation-policy";
import { ReservationCartCard } from "@/features/card-reservations/components/reservation-cart-card";
import { TradeOfferPanel } from "@/features/trade-offers/components/trade-offer-panel";
import {
  rememberGuestContact,
  rememberGuestName,
  rememberedGuestContact,
  rememberedGuestName,
} from "@/features/trade-offers/lib/guest-identity";
import { PublicComposerEmpty } from "@/features/public-cards/components/public-composer-empty";
import { PublicComposerHeader } from "@/features/public-cards/components/public-composer-header";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  PUBLIC_COMPOSER_CLASS,
  PUBLIC_COMPOSER_SUBMIT_BAR_CLASS,
} from "@/lib/constants/public-cards";
import { useCardReservationsContext } from "@/lib/card-reservations-context";
import type { ReservationComposerPageProps } from "@/lib/interfaces/card-reservations";
import { toast } from "@/lib/toast";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  cardReservationFormSchema,
  type CardReservationFormValues,
} from "@magic-vault/shared";
import { Callout } from "@/components/callout";
import {
  IconAlertTriangle,
  IconBookmark,
  IconLoader2,
  IconPlus,
} from "@tabler/icons-react";
import { useQueryClient } from "@tanstack/react-query";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { GuestAccountNotice } from "@/features/public-cards/components/guest-account-notice";
import { useGuestAccount } from "@/features/public-cards/api/use-guest-account";

export function ReservationComposerPage({
  source,
  sourceName,
  showsPrices,
  policy,
  isVisible,
  onBack,
  onOpenCard,
  pageEnd,
}: ReservationComposerPageProps) {
  const { t } = useTranslation("cards");
  const queryClient = useQueryClient();
  const reservations = useCardReservationsContext();
  const isKiosk = reservations?.isKiosk ?? false;
  const guestFieldAutoComplete = isKiosk ? "off" : undefined;
  const { mustLogIn, promptGuestToLogIn } = useGuestAccount(
    "reservations",
    reservations?.requiresAccount ?? false,
  );
  const { priceOf, format } = usePriceSource();
  const isMobile = useIsMobile();
  const formId = useId();
  const nameId = useId();
  const contactId = useId();
  const contactHintId = useId();
  const noteId = useId();
  const form = useForm<CardReservationFormValues>({
    resolver: zodResolver(cardReservationFormSchema),
    defaultValues: {
      guestName: isKiosk ? "" : rememberedGuestName(),
      guestContact: isKiosk ? "" : rememberedGuestContact(),
      guestNote: "",
    },
  });
  useAccountGuestDetails(form, !isKiosk);
  const { errors, isSubmitting } = form.formState;
  const cart = reservations?.cart ?? [];
  const holdDays = reservations?.holdDays ?? 0;
  const rows = cart.map((entry) => ({
    entry,
    queueLength: reservations?.queueLengthOf(entry.scanId) ?? 0,
    price: showsPrices
      ? entry.sellPrice !== undefined
        ? entry.sellPrice
        : priceOf(entry.card, { isFoil: entry.isFoil, foilType: entry.foilType ?? undefined, stamp: entry.stamp }, entry.condition)
      : null,
  }));
  const heldCount = rows.filter((row) => row.queueLength === 0).length;
  const waitingRows = rows.filter((row) => row.queueLength > 0);
  const waitingCount = waitingRows.length;
  const isNextForEveryWaitingCard = waitingRows.every((row) => row.queueLength === 1);
  const total = rows.reduce((sum, row) => sum + (row.price ?? 0), 0);
  const hasMissingPrices = rows.some((row) => row.price == null);
  const isReady = cart.length > 0;

  const emptyCart = () => {
    if (!reservations) return;
    const removed = cart;
    reservations.clearCart();
    toast.success(
      t("reservations.cartEmptied"),
      isKiosk
        ? undefined
        : { action: { label: t("undo"), onClick: () => reservations.restoreToCart(removed) } },
    );
  };

  const submit = form.handleSubmit(async (values) => {
    if (!isReady || !reservations || mustLogIn) return;
    try {
      const created = await reserveCards(
        source,
        { ...values, scanIds: cart.map((entry) => entry.scanId) },
        isKiosk,
      );
      if (isKiosk) {
        form.reset({ guestName: "", guestContact: "", guestNote: "" });
      } else {
        rememberGuestName(values.guestName);
        rememberGuestContact(values.guestContact);
        form.reset({ ...values, guestNote: "" });
      }
      reservations.clearCart();
      toast.success(
        created.waitingCount === 0
          ? t("reservations.created", { count: created.heldCount })
          : t("reservations.createdWithLine", {
              count: created.heldCount + created.waitingCount,
              waiting: created.waitingCount,
            }),
      );
      if (isKiosk) onBack();
      else promptGuestToLogIn();
    } catch (error) {
      toast.error(
        error instanceof Error && error.message ? error.message : t("reservations.createFailed"),
      );
    } finally {
      void queryClient.invalidateQueries({ queryKey: publicCardReservationsKey(source) });
    }
  });

  const submitBlock = (
    <>
      <div role="status" className="flex items-baseline justify-between gap-3 text-control">
        <span>
          {mustLogIn
            ? t("reservations.account.logInRequiredHint")
            : !isReady
              ? t("reservations.needCards")
              : waitingCount === 0
                ? t("reservations.summaryHeld", { count: heldCount })
                : t("reservations.summaryWithLine", {
                    count: cart.length,
                    held: heldCount,
                    waiting: waitingCount,
                  })}
        </span>
        {isReady && showsPrices && (
          <span className="shrink-0 text-base font-semibold tabular-nums">
            {t("reservations.total", { total: format(total) })}
          </span>
        )}
      </div>
      {isReady && showsPrices && hasMissingPrices && (
        <p className="text-xs text-foreground/70">{t("reservations.missingPrices")}</p>
      )}
      <Button type="submit" size="lg" disabled={!isReady || mustLogIn || isSubmitting}>
        {isSubmitting ? (
          <IconLoader2 className="animate-spin motion-reduce:animate-none" />
        ) : (
          <IconBookmark />
        )}
        {t("reservations.submit", { count: cart.length })}
      </Button>
    </>
  );

  return (
    <form id={formId} onSubmit={submit} className="flex min-h-full flex-col">
      <div className={PUBLIC_COMPOSER_CLASS}>
        <PublicComposerHeader
          title={t("reservations.composerTitle")}
          description={t("reservations.composerDescription", { source: sourceName, count: holdDays })}
          isVisible={isVisible}
          onBack={onBack}
          emptyLabel={t("reservations.emptyCart")}
          onEmpty={isReady ? emptyCart : null}
        />

        {waitingCount > 0 && (
          <Callout
            variant="warning"
            icon={IconAlertTriangle}
            title={t("reservations.reservedWarningTitle", {
              count: waitingCount,
              name: waitingRows[0].entry.card.name,
            })}
          >
            {isNextForEveryWaitingCard
              ? t("reservations.reservedWarningNext", { count: waitingCount })
              : t("reservations.reservedWarningInLine")}
          </Callout>
        )}

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-start md:gap-3">
          <TradeOfferPanel
            headingId={`${formId}-cards`}
            title={t("reservations.cardsTitle", { count: cart.length })}
            description={t("reservations.cardsDescription")}
          >
            {cart.length === 0 ? (
              <PublicComposerEmpty
                message={t("reservations.cartEmpty")}
                actionLabel={t("reservations.browseCards")}
                onAction={onBack}
              />
            ) : (
              <>
                <ul className="flex flex-col divide-y divide-border border-y">
                  {rows.map(({ entry, queueLength, price }) => (
                    <ReservationCartCard
                      key={entry.scanId}
                      entry={entry}
                      queueLength={queueLength}
                      holdDays={holdDays}
                      price={price}
                      showsPrices={showsPrices}
                      onRemove={() => reservations?.removeFromCart(entry.scanId)}
                    />
                  ))}
                </ul>
                <Button type="button" variant="outline" className="self-start" onClick={onBack}>
                  <IconPlus />
                  {t("reservations.addMoreCards")}
                </Button>
              </>
            )}
          </TradeOfferPanel>

          <TradeOfferPanel
            className="md:sticky md:top-3"
            headingId={`${formId}-details`}
            title={t("reservations.detailsTitle")}
            description={t("reservations.detailsDescription")}
          >
            {!isKiosk && (
              <GuestAccountNotice
                kind="reservations"
                isAccountRequired={reservations?.requiresAccount ?? false}
              />
            )}
            <Field data-invalid={!!errors.guestName}>
              <FieldLabel htmlFor={nameId}>{t("reservations.nameLabel")}</FieldLabel>
              <Input
                id={nameId}
                autoComplete={guestFieldAutoComplete ?? "name"}
                {...form.register("guestName")}
              />
              <FieldError errors={[errors.guestName]} />
            </Field>
            <Field data-invalid={!!errors.guestContact}>
              <FieldLabel htmlFor={contactId}>{t("reservations.contactLabel")}</FieldLabel>
              <Input
                id={contactId}
                autoComplete={guestFieldAutoComplete}
                aria-describedby={contactHintId}
                {...form.register("guestContact")}
              />
              <FieldDescription id={contactHintId}>{t("reservations.contactHint")}</FieldDescription>
              <FieldError errors={[errors.guestContact]} />
            </Field>
            <Field data-invalid={!!errors.guestNote}>
              <FieldLabel htmlFor={noteId}>{t("reservations.noteLabel")}</FieldLabel>
              <Textarea
                id={noteId}
                rows={2}
                autoComplete={guestFieldAutoComplete}
                {...form.register("guestNote")}
              />
              <FieldError errors={[errors.guestNote]} />
            </Field>
            {policy && <ReservationPolicy policy={policy} />}
            {!isMobile && <div className="flex flex-col gap-2 border-t pt-3">{submitBlock}</div>}
          </TradeOfferPanel>
        </div>

        <GuestCardReservationList onOpenCard={onOpenCard} />
        {pageEnd}
      </div>
      {isMobile && <div className={PUBLIC_COMPOSER_SUBMIT_BAR_CLASS}>{submitBlock}</div>}
    </form>
  );
}
