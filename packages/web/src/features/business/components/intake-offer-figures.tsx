import { CompactCount, CompactPrice } from "@/components/compact-value";
import type { IntakeOfferFiguresProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function IntakeOfferFigures({ lot, showsMoney, isLive }: IntakeOfferFiguresProps) {
  const { t } = useTranslation(["business", "common"]);
  const usesOffers = lot.sourceType !== "opened";
  const isAccepted = lot.status === "accepted";
  const figures = [
    { key: "cards", label: t("intake.stats.cards"), value: <CompactCount value={lot.cardCount} /> },
    ...(showsMoney && lot.marketTotal != null
      ? [{ key: "market", label: t("intake.stats.market"), value: <CompactPrice value={lot.marketTotal} /> }]
      : []),
    ...(showsMoney && isAccepted && lot.paidTotal != null
      ? [{ key: "paid", label: t("intake.stats.paid"), value: <CompactPrice value={lot.paidTotal} /> }]
      : []),
    ...(showsMoney && usesOffers && !isAccepted && lot.cashOffer != null
      ? [{ key: "cash", label: t("intake.stats.cash"), value: <CompactPrice value={lot.cashOffer} /> }]
      : []),
    ...(showsMoney && usesOffers && !isAccepted && lot.creditOffer != null
      ? [{ key: "credit", label: t("intake.stats.credit"), value: <CompactPrice value={lot.creditOffer} /> }]
      : []),
  ];
  return (
    <section className="flex flex-col gap-2 rounded-card border bg-card p-3">
      <div className="flex items-center gap-1.5">
        {isLive && (
          <span
            aria-hidden
            className="size-1.5 shrink-0 rounded-full bg-success animate-pulse motion-reduce:animate-none"
          />
        )}
        <h3 className="font-heading text-sm font-semibold text-foreground">
          {t(isLive && usesOffers ? "intake.liveOffer" : "intake.summary")}
        </h3>
        {isLive && <span className="sr-only">{t("common:a11y.live")}</span>}
      </div>
      <dl
        aria-live={isLive ? "polite" : undefined}
        className={cn("grid gap-x-4 gap-y-2", figures.length > 3 ? "grid-cols-4" : "grid-cols-3")}
      >
        {figures.map((figure) => (
          <div key={figure.key} className="min-w-0">
            <dt className="truncate text-2xs text-foreground/70">{figure.label}</dt>
            <dd className="truncate text-base font-semibold tabular-nums text-foreground">
              {figure.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
