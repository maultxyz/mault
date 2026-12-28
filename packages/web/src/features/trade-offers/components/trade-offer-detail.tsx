import { Callout } from "@/components/callout";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { MobilePageHeader } from "@/components/mobile-page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ViewTabs } from "@/components/view-tabs";
import {
  useRespondToTradeOffer,
  useTradeOfferPicking,
} from "@/features/trade-offers/api/trade-offers";
import { GuestModerationActions } from "@/features/guest-moderation/components/guest-moderation-actions";
import { TradeOfferOfferedCash } from "@/features/trade-offers/components/trade-offer-offered-cash";
import { TradeOfferPickList } from "@/features/trade-offers/components/trade-offer-pick-list";
import { TradeOfferPickProgress } from "@/features/trade-offers/components/trade-offer-pick-progress";
import { TradeOfferReviewSide } from "@/features/trade-offers/components/trade-offer-review-side";
import { TradeOfferValueSummary } from "@/features/trade-offers/components/trade-offer-value-summary";
import { TradeOfferBalanceLine } from "@/features/trade-offers/components/trade-offer-balance-line";
import { TradeOfferExchangeBoard } from "@/features/trade-offers/components/trade-offer-exchange-board";
import { TradeOfferPartnerBar } from "@/features/trade-offers/components/trade-offer-partner-bar";
import { TradeOfferConflictNotices } from "@/features/trade-offers/components/trade-offer-conflict-notices";
import { TradeOfferRowBadge } from "@/features/trade-offers/components/trade-offer-row-badge";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_PAGE_BODY_CLASS } from "@/lib/constants/nav";
import {
  TRADE_OFFER_ACCEPT_HINT_KEYS,
  TRADE_OFFER_STATUS_BADGE_VARIANTS,
  TRADES_PATH,
  tradeOfferCounterPagePath,
} from "@/lib/constants/trade-offers";
import { ResponsiveSegmented } from "@/components/responsive-segmented";
import { useHasBusinessTools } from "@/features/business/api/use-has-business-tools";
import type {
  TradeOfferAcceptChoice,
  TradeOfferConfirmation,
  TradeOfferDetailProps,
  TradeOfferSide,
  TradeOfferTermsView,
} from "@/lib/interfaces/trade-offers";
import { cn } from "@/lib/utils";
import { picksPath } from "@/lib/constants/business";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { Link } from "react-router-dom";
import { tradeOfferCounterView } from "@/features/trade-offers/lib/trade-offer-counter-view";
import { tradeOfferSourceLabel } from "@/features/trade-offers/lib/trade-offer-source-label";
import {
  TRADE_OFFER_THEY_OFFER_TITLE_KEYS,
  canCounterTradeOffer,
  canCreateTradeOfferCounters,
  isTradeOfferCountered,
  isTradeOfferBeingPicked,
  tradeOfferOfferKind,
  tradeOfferOfferedCardCount,
  tradeOfferPickProgress,
  tradeOfferAcceptMode,
  formatTradeOfferCash,
} from "@magic-vault/shared";
import { IconArrowBackUp, IconCash, IconCheck, IconChecks, IconInfoCircle, IconLoader2, IconTruckDelivery, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { TradeLookingForUpdate } from "@/features/looking-for-list/components/trade-looking-for-update";
import { TradeOfferReceivedCards } from "@/features/trade-offers/components/trade-offer-received-cards";
import { useHotkeys } from "@/hooks/use-hotkeys";
import { HotkeyHint } from "@/components/hotkey-hint";
import { useTranslation } from "react-i18next";

export function TradeOfferDetail({ offer }: TradeOfferDetailProps) {
  const { t, i18n } = useTranslation("common");
  const isMobile = useIsMobile();
  const respond = useRespondToTradeOffer();
  const picking = useTradeOfferPicking(offer);
  const [visibleSide, setVisibleSide] = useState<TradeOfferSide>("wanted");
  const [confirmation, setConfirmation] = useState<TradeOfferConfirmation>(null);
  const isPending = offer.status === "pending";
  const isCountered = isTradeOfferCountered(offer);
  const counterView = tradeOfferCounterView(offer);
  const canCounter =
    canCreateTradeOfferCounters({
      tradeCounterOffers: useFeatureFlag("tradeCounterOffers"),
      mobileShopTools: useFeatureFlag("mobileShopTools"),
      isPhone: isMobile,
    }) && canCounterTradeOffer(offer);
  const [termsView, setTermsView] = useState<TradeOfferTermsView>("counter");
  const isPicking = isTradeOfferBeingPicked(offer);
  const acceptMode = tradeOfferAcceptMode({
    tradePicksEnabled: useFeatureFlag("tradePicks"),
    hasBusinessTools: useHasBusinessTools(),
  });
  const asksForPick = acceptMode === "askForPick";
  const [acceptChoice, setAcceptChoice] = useState<TradeOfferAcceptChoice>("pick");
  const removesCardsNow = acceptMode === "removeNow" || (asksForPick && acceptChoice === "removeNow");
  const progress = tradeOfferPickProgress(offer.wanted, picking.remainingScanIds);
  const offeredCount = tradeOfferOfferedCardCount(offer);
  const formatDate = (value: string) =>
    new Date(value).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" });
  const isInPerson = offer.linkKind === "inPerson";
  const title = isInPerson
    ? offer.guestName
      ? t("tradeOffers.inPerson.reviewTitle", { name: offer.guestName })
      : t("tradeOffers.inPerson.title")
    : t("tradeOffers.reviewTitle", {
        name: offer.guestName || t("tradeOffers.library.unnamedGuest"),
      });
  const description = isInPerson
    ? t("tradeOffers.inPerson.recordedOn", { date: formatDate(offer.createdAt) })
    : t("tradeOffers.reviewDescription", {
        source: tradeOfferSourceLabel(offer, t),
        date: formatDate(offer.createdAt),
      });
  const isBusy = respond.isPending || picking.finish.isPending;
  const canRespondByKey = isPending && !isBusy && confirmation === null;
  useHotkeys({
    tradeAccept: canRespondByKey && !isCountered ? () => setConfirmation("accept") : undefined,
    tradeDecline: canRespondByKey ? () => setConfirmation("decline") : undefined,
  });

  const confirm = () => {
    if (confirmation === "finish") {
      picking.finish.mutate(undefined, { onSettled: () => setConfirmation(null) });
    } else if (confirmation === "accept" || confirmation === "decline") {
      respond.mutate(
        {
          guid: offer.guid,
          accepts: confirmation === "accept",
          guestName: offer.guestName || t("tradeOffers.library.unnamedGuest"),
          removesCardsNow,
        },
        { onSettled: () => setConfirmation(null) },
      );
    }
  };

  const actions = isPending ? (
    <>
      <Button
        variant="destructive"
        className="max-md:flex-1"
        disabled={isBusy}
        onClick={() => setConfirmation("decline")}
      >
        {respond.isPending && respond.variables?.accepts === false ? (
          <IconLoader2 className="animate-spin motion-reduce:animate-none" />
        ) : (
          <IconX />
        )}
        {t("tradeOffers.decline")}
        <HotkeyHint id="tradeDecline" />
      </Button>
      {canCounter && (
        <Button
          variant="outline"
          className="max-md:flex-1"
          disabled={isBusy}
          nativeButton={false}
          render={<Link to={tradeOfferCounterPagePath(offer.guid)} />}
        >
          <IconArrowBackUp />
          {t("tradeOffers.counter.button")}
        </Button>
      )}
      {!isCountered && (
        <Button className="max-md:flex-1" disabled={isBusy} onClick={() => setConfirmation("accept")}>
          {respond.isPending && respond.variables?.accepts ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconCheck />}
          {t("tradeOffers.accept")}
          <HotkeyHint id="tradeAccept" />
        </Button>
      )}
    </>
  ) : isPicking ? (
    <Button className="max-md:flex-1" disabled={isBusy} onClick={() => setConfirmation("finish")}>
      {picking.finish.isPending ? (
        <IconLoader2 className="animate-spin motion-reduce:animate-none" />
      ) : (
        <IconChecks />
      )}
      {t("tradeOffers.pickList.finish")}
    </Button>
  ) : offer.pick ? (
    <Button
      variant={offer.pick.status === "open" ? "default" : "outline"}
      className="max-md:flex-1"
      nativeButton={false}
      render={<Link to={picksPath(offer.pick.guid)} />}
    >
      <IconTruckDelivery />
      {t("tradeOffers.openPick")}
    </Button>
  ) : null;

  const sideTabs = (
    <ViewTabs
      items={[
        { key: "wanted", label: t("tradeOffers.sideTabs.wanted", { count: offer.wanted.length }) },
        { key: "offered", label: t("tradeOffers.sideTabs.offered", { count: offeredCount }) },
      ]}
      value={visibleSide}
      onChange={setVisibleSide}
      label={t("tradeOffers.sideTabs.label")}
      fill={isMobile}
      className="md:hidden"
    />
  );

  const sideClassName = (side: TradeOfferSide) =>
    cn(
      "p-3 max-md:rounded-card max-md:border max-md:bg-card md:p-2.5",
      visibleSide !== side && "max-md:hidden",
    );

  const senderDetails = (
    <>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-control">
        {!isInPerson && offer.isFromAccount !== undefined && (
          <>
            <dt className="text-foreground/70">{t("guestKind.label")}</dt>
            <dd>
              {offer.isFromAccount
                ? t("guestKind.signedInDescription")
                : t("guestKind.guestDescription")}
            </dd>
          </>
        )}
        <dt className="text-foreground/70">{t("tradeOffers.contact")}</dt>
        <dd className={offer.guestContact ? "break-words select-all" : "text-foreground/70"}>
          {offer.guestContact || t("tradeOffers.noContact")}
        </dd>
        {offer.guestNote && (
          <>
            <dt className="text-foreground/70">{t("tradeOffers.note")}</dt>
            <dd className="break-words whitespace-pre-line">{offer.guestNote}</dd>
          </>
        )}
      </dl>
      {!isInPerson && offer.isGuestBlocked !== undefined && (
        <GuestModerationActions
          target={{ source: "tradeOffer", guid: offer.guid }}
          guestName={offer.guestName || t("tradeOffers.library.unnamedGuest")}
          isGuestBlocked={offer.isGuestBlocked}
        />
      )}
    </>
  );

  const statusDetails = (
    <>
      <TradeOfferConflictNotices offer={offer} canCounter={canCounter} />
      {isPending && offer.counter ? (
        <Callout
          variant="info"
          icon={IconArrowBackUp}
          title={t("tradeOffers.counter.waitingTitle")}
        >
          <p>
            {t("tradeOffers.counter.waitingDescription", {
              date: formatDate(offer.counter.counteredAt),
              name: offer.guestName || t("tradeOffers.library.unnamedGuest"),
            })}
          </p>
          {offer.counter.note && (
            <p className="mt-1 break-words whitespace-pre-line">
              {t("tradeOffers.counter.yourNote", { note: offer.counter.note })}
            </p>
          )}
        </Callout>
      ) : isPending ? (
        <Callout variant="info" icon={IconInfoCircle}>
          {t(TRADE_OFFER_ACCEPT_HINT_KEYS[acceptMode])}
        </Callout>
      ) : (
        <p className="flex flex-wrap items-center gap-1.5 text-control">
          {isMobile && (
            <Badge variant={TRADE_OFFER_STATUS_BADGE_VARIANTS[offer.status]}>
              {t(`tradeOffers.library.status.${offer.status}`)}
            </Badge>
          )}
          {offer.respondedAt &&
            (isMobile
              ? formatDate(offer.respondedAt)
              : t("tradeOffers.library.answeredOn", { date: formatDate(offer.respondedAt) }))}
          {offer.pick && (
            <span className="text-foreground/70">
              {t(`tradeOffers.pickStatus.${offer.pick.status}`)}
            </span>
          )}
        </p>
      )}
      {isPicking && (
        <TradeOfferPickProgress
          pickedCount={progress.pickedCount}
          totalCount={progress.totalCount}
        />
      )}
    </>
  );

  const cardLists = (
    <div className="grid items-start gap-3 md:grid-cols-2 md:items-stretch md:gap-0 md:divide-x md:divide-border md:rounded-card md:bg-card">
      {isPicking ? (
        <TradeOfferPickList
          offer={offer}
          remainingScanIds={picking.remainingScanIds}
          placements={picking.placements}
          onPicked={picking.markPicked}
          className={sideClassName("wanted")}
        />
      ) : (
        <TradeOfferReviewSide
          title={
            isInPerson
              ? t("tradeOffers.inPerson.youGave", { count: offer.wanted.length })
              : t("tradeOffers.theyWant", { count: offer.wanted.length })
          }
          cards={offer.wanted}
          prices={offer.wantedPrices}
          placements={offer.wantedPlacements}
          priceSource={offer.priceSource}
          className={sideClassName("wanted")}
        >
          {offer.givenCash && (
            <p className="flex items-center gap-2 rounded-lg bg-foreground/6 p-2 text-control font-medium">
              <IconCash aria-hidden className="size-4 shrink-0 text-foreground/70" />
              {t("tradeOffers.cashAmount", { amount: formatTradeOfferCash(offer.givenCash) })}
            </p>
          )}
        </TradeOfferReviewSide>
      )}
      <TradeOfferReviewSide
        title={
          isInPerson
            ? t("tradeOffers.inPerson.youGot", { count: offeredCount })
            : t(TRADE_OFFER_THEY_OFFER_TITLE_KEYS[tradeOfferOfferKind(offer)], { count: offeredCount })
        }
        cards={offer.offered}
        prices={offer.offeredPrices}
        priceSource={offer.priceSource}
        className={sideClassName("offered")}
      >
        <TradeOfferOfferedCash offer={offer} />
      </TradeOfferReviewSide>
    </div>
  );

  const body = (
    <>
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 rounded-card border bg-card p-3">
          {senderDetails}
          {statusDetails}
        </div>
        <TradeOfferValueSummary offer={offer} />
      </div>
      <TradeLookingForUpdate offer={offer} />
      <TradeOfferReceivedCards offer={offer} />
      {sideTabs}
      {cardLists}
    </>
  );

  const shownTerms = counterView && termsView === "counter" ? counterView : offer;

  const desktopBody = (
    <>
      <TradeOfferPartnerBar offer={offer} />
      {statusDetails}
      {counterView && (
        <ViewTabs
          items={[
            { key: "counter", label: t("tradeOffers.counter.tabs.counter") },
            { key: "original", label: t("tradeOffers.counter.tabs.original") },
          ]}
          value={termsView}
          onChange={setTermsView}
          label={t("tradeOffers.counter.tabs.label")}
        />
      )}
      <TradeOfferExchangeBoard
        key={counterView && termsView === "counter" ? "counter" : "original"}
        offer={shownTerms}
        pickList={
          isPicking ? (
            <TradeOfferPickList
              offer={offer}
              remainingScanIds={picking.remainingScanIds}
              placements={picking.placements}
              onPicked={picking.markPicked}
            />
          ) : undefined
        }
      />
      <TradeLookingForUpdate offer={offer} />
      <TradeOfferReceivedCards offer={offer} />
    </>
  );

  const dialog = (
    <ConfirmDialog
      open={confirmation != null}
      onOpenChange={(open) => {
        if (!open && !isBusy) setConfirmation(null);
      }}
      title={
        confirmation === "finish"
          ? t("tradeOffers.pickList.finishTitle")
          : confirmation === "decline"
            ? t("tradeOffers.declineTitle")
            : t("tradeOffers.acceptTitle")
      }
      description={
        confirmation === "finish"
          ? t("tradeOffers.pickList.finishDescription", { count: picking.remainingScanIds.length })
          : confirmation === "decline"
            ? t("tradeOffers.declineDescription")
            : t(
                acceptMode === "pickList"
                  ? "tradeOffers.pickList.acceptDescription"
                  : removesCardsNow
                    ? "tradeOffers.removeAcceptDescription"
                    : "tradeOffers.pickAcceptDescription",
                { count: offer.wanted.length },
              )
      }
      confirmLabel={
        confirmation === "finish"
          ? t("tradeOffers.pickList.finish")
          : confirmation === "decline"
            ? t("tradeOffers.decline")
            : t("tradeOffers.accept")
      }
      cancelLabel={t("actions.cancel")}
      destructive={confirmation === "finish" || confirmation === "decline"}
      isPending={isBusy}
      onConfirm={confirm}
    >
      {confirmation === "accept" && asksForPick && (
        <div className="flex flex-col gap-1.5">
          <p className="text-control font-medium">{t("tradeOffers.acceptPickQuestion")}</p>
          <ResponsiveSegmented<TradeOfferAcceptChoice>
            label={t("tradeOffers.acceptPickQuestion")}
            items={[
              { key: "pick", label: t("tradeOffers.acceptPickYes") },
              { key: "removeNow", label: t("tradeOffers.acceptPickNo") },
            ]}
            value={acceptChoice}
            onChange={setAcceptChoice}
          />
        </div>
      )}
    </ConfirmDialog>
  );

  if (isMobile) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MobilePageHeader title={title} subtitle={description} backTo={TRADES_PATH} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={MOBILE_PAGE_BODY_CLASS}>{body}</div>
        </div>
        {actions && (
          <div className="flex shrink-0 gap-1.5 border-t bg-background/80 p-2 backdrop-blur-2xl">
            {actions}
          </div>
        )}
        {dialog}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="sticky -top-2 z-10 -mx-3 -mt-2 flex flex-wrap items-center gap-1.5 border-b bg-background/80 p-2 pl-3 backdrop-blur-2xl">
        <div className="mr-auto min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="truncate font-heading text-lg font-semibold">{title}</h2>
            <TradeOfferRowBadge offer={offer} />
          </div>
          <p className="text-xs text-foreground/70">{description}</p>
        </div>
        <TradeOfferBalanceLine offer={shownTerms} />
        {actions}
      </div>
      {desktopBody}
      {dialog}
    </div>
  );
}
