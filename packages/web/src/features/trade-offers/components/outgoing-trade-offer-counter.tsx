import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { useAnswerTradeOfferCounter } from "@/features/trade-offers/api/trade-offer-counters";
import { TradeOfferReviewSide } from "@/features/trade-offers/components/trade-offer-review-side";
import type { OutgoingTradeOfferCounterProps, TradeOfferCounterCashProps } from "@/lib/interfaces/trade-offers";
import { toast } from "@/lib/toast";
import {
  DEFAULT_PRICE_SOURCE,
  formatTradeOfferCash,
  type TradeOfferCounterAnswer,
} from "@magic-vault/shared";
import { IconArrowBackUp, IconCash, IconCheck, IconLoader2, IconX } from "@tabler/icons-react";
import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

function CounterCash({ cash }: TradeOfferCounterCashProps) {
  const { t } = useTranslation("common");
  if (!cash) return null;
  return (
    <p className="flex items-center gap-2 rounded-lg bg-foreground/6 p-2 text-control font-medium">
      <IconCash aria-hidden className="size-4 shrink-0 text-foreground/70" />
      {t("tradeOffers.cashAmount", { amount: formatTradeOfferCash(cash) })}
    </p>
  );
}

export function OutgoingTradeOfferCounter({ offer, counter }: OutgoingTradeOfferCounterProps) {
  const { t, i18n } = useTranslation("common");
  const headingId = useId();
  const answer = useAnswerTradeOfferCounter(offer.guid);
  const [confirming, setConfirming] = useState<TradeOfferCounterAnswer | null>(null);
  const getPrices = useMemo(() => counter.wanted.map(() => null), [counter.wanted]);
  const givePrices = useMemo(() => counter.offered.map(() => null), [counter.offered]);
  const giveCount = counter.offered.reduce((sum, card) => sum + card.quantity, 0);
  const shopName = offer.sentToName ?? t("tradeOffers.sent.unknownRecipient");
  const sentOn = new Date(counter.counteredAt).toLocaleString(i18n.language, {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const confirm = () => {
    if (!confirming) return;
    answer.mutate(confirming, {
      onSuccess: () => {
        toast.success(
          t(confirming === "accept" ? "tradeOffers.sent.counter.accepted" : "tradeOffers.sent.counter.declined"),
        );
        setConfirming(null);
      },
      onError: (error) => {
        toast.error(error.message || t("tradeOffers.sent.counter.failed"));
        setConfirming(null);
      },
    });
  };

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3 rounded-card border bg-card p-3 ring-2 ring-primary md:gap-2 md:p-2.5">
      <div className="flex flex-wrap items-start gap-2">
        <IconArrowBackUp aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={headingId} className="font-heading text-base font-semibold">
            {t("tradeOffers.sent.counter.title", { name: shopName })}
          </h2>
          <p className="text-xs text-foreground/70">
            {t("tradeOffers.sent.counter.description", { date: sentOn })}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 max-md:w-full">
          <Button
            variant="outline"
            className="max-md:flex-1"
            disabled={answer.isPending}
            onClick={() => setConfirming("decline")}
          >
            <IconX />
            {t("tradeOffers.sent.counter.decline")}
          </Button>
          <Button className="max-md:flex-1" disabled={answer.isPending} onClick={() => setConfirming("accept")}>
            {answer.isPending ? <IconLoader2 className="animate-spin motion-reduce:animate-none" /> : <IconCheck />}
            {t("tradeOffers.sent.counter.accept")}
          </Button>
        </div>
      </div>
      {counter.note && (
        <p className="rounded-lg bg-foreground/6 p-2 text-control break-words whitespace-pre-line">
          <span className="font-medium">{t("tradeOffers.sent.counter.message")}: </span>
          {counter.note}
        </p>
      )}
      <div className="grid items-start gap-3 md:grid-cols-2 md:gap-2">
        <TradeOfferReviewSide
          title={t("tradeOffers.sent.counter.youGet", { count: counter.wanted.length })}
          cards={counter.wanted}
          prices={getPrices}
          priceSource={DEFAULT_PRICE_SOURCE}
          showsPrices={false}
        >
          <CounterCash cash={counter.givenCash} />
        </TradeOfferReviewSide>
        <TradeOfferReviewSide
          title={t("tradeOffers.sent.counter.youGive", { count: giveCount })}
          cards={counter.offered}
          prices={givePrices}
          priceSource={DEFAULT_PRICE_SOURCE}
          showsPrices={false}
        >
          <CounterCash cash={counter.offeredCash} />
        </TradeOfferReviewSide>
      </div>
      <ConfirmDialog
        open={confirming !== null}
        onOpenChange={(open) => {
          if (!open && !answer.isPending) setConfirming(null);
        }}
        title={t(
          confirming === "decline" ? "tradeOffers.sent.counter.declineTitle" : "tradeOffers.sent.counter.acceptTitle",
        )}
        description={t(
          confirming === "decline"
            ? "tradeOffers.sent.counter.declineDescription"
            : "tradeOffers.sent.counter.acceptDescription",
          { name: shopName },
        )}
        confirmLabel={t(
          confirming === "decline" ? "tradeOffers.sent.counter.decline" : "tradeOffers.sent.counter.accept",
        )}
        cancelLabel={t("actions.cancel")}
        destructive={confirming === "decline"}
        isPending={answer.isPending}
        onConfirm={confirm}
      />
    </section>
  );
}
