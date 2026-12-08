import { Button } from "@/components/ui/button";
import { ListSkeleton } from "@/components/list-skeleton";
import { intakeLotCardsQueryOptions } from "@/features/business/api/business";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { useSaveIntakeOffer } from "@/features/business/api/use-save-intake-offer";
import { IntakeOfferEditor } from "@/features/business/components/intake-offer-editor";
import { IntakeOfferInlineForm } from "@/features/business/components/intake-offer-inline-form";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { usePriceSource } from "@/hooks/use-price-source";
import {
  SCANNER_BUY_RECENT_CARDS_COUNT,
  SCANNER_BUY_RECENT_CARDS_PAGE,
  SCANNER_BUY_RECENT_CARDS_SKELETON_ROWS,
} from "@/lib/constants/business";
import type { ScannerBuyRecentCardsProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { buylistOfferFor, MISSING_PRICE_TEXT } from "@magic-vault/shared";
import { IconChevronDown, IconLoader2, IconPencil } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

export function ScannerBuyRecentCards({ lot, editsOffers }: ScannerBuyRecentCardsProps) {
  const { t } = useTranslation("business");
  const { format } = usePriceSource();
  const { access } = useBusinessAccess();
  const [isExpanded, setIsExpanded] = useState(false);
  const isMobile = useIsMobile();
  const [editingScanId, setEditingScanId] = useState<string | null>(null);
  const { buylist, saveOffer } = useSaveIntakeOffer(lot.guid);
  const listId = useId();
  const { data, isPending, refetch } = useQuery({
    ...intakeLotCardsQueryOptions(lot.guid, SCANNER_BUY_RECENT_CARDS_PAGE),
    enabled: isExpanded,
  });
  const listedCardCount = useRef(lot.cardCount);
  useEffect(() => {
    if (listedCardCount.current === lot.cardCount) return;
    listedCardCount.current = lot.cardCount;
    if (isExpanded) void refetch({ cancelRefetch: false });
  }, [isExpanded, lot.cardCount, refetch]);
  const cards = (data?.items ?? []).slice(0, SCANNER_BUY_RECENT_CARDS_COUNT);
  const savingCardCount = data
    ? Math.min(
        Math.max(0, lot.cardCount - data.total),
        SCANNER_BUY_RECENT_CARDS_COUNT,
      )
    : 0;
  const showsMoney = access?.canViewCosts ?? false;
  const usesOffers = lot.sourceType !== "opened";

  return (
    <div data-tour="scanner-buy-recent" className="flex flex-col gap-1.5">
      <Button
        variant="ghost"
        className="-ml-2 self-start"
        aria-expanded={isExpanded}
        aria-controls={listId}
        onClick={() => setIsExpanded((previous) => !previous)}
      >
        <IconChevronDown
          className={cn(
            "transition-transform motion-reduce:transition-none",
            !isExpanded && "-rotate-90",
          )}
        />
        {t("scannerBuy.recentCards")}
      </Button>
      {isExpanded && (
        <div id={listId}>
          {isPending ? (
            <ListSkeleton
              rows={SCANNER_BUY_RECENT_CARDS_SKELETON_ROWS}
              hasSubtitle
              hasTrailing={showsMoney}
              className="gap-0 divide-y divide-border rounded-lg bg-foreground/6"
              rowClassName="min-h-9 gap-3 px-3"
            />
          ) : cards.length === 0 && savingCardCount === 0 ? (
            <p className="text-xs text-foreground/70">{t("scannerBuy.noRecentCards")}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg bg-foreground/6">
              {Array.from({ length: savingCardCount }, (_, index) => (
                <li
                  key={`saving-${index}`}
                  className="flex min-h-9 items-center gap-2 px-3 py-1 text-sm text-foreground/70"
                >
                  <IconLoader2
                    aria-hidden
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                  {t("scannerBuy.savingCard")}
                </li>
              ))}
              {cards.map((entry) => (
                <li
                  key={entry.scanId}
                  className="flex flex-col gap-2 px-3 py-1"
                  title={entry.belowMinimum ? t("intake.belowMinimum.rowTitle") : undefined}
                >
                  <div className="flex min-h-9 items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-sm font-medium",
                          entry.belowMinimum && "text-foreground/70 line-through",
                        )}
                      >
                        {entry.card.name}
                        {entry.belowMinimum && (
                          <span className="sr-only">{`, ${t("intake.belowMinimum.rowTitle")}`}</span>
                        )}
                      </p>
                      <p className="truncate text-2xs text-foreground/70">
                        {[
                          `${entry.card.set.toUpperCase()} ${entry.card.collectorNumber}`,
                          entry.condition,
                          ...(entry.isFoil ? [t("table.foil")] : []),
                        ].join(" · ")}
                      </p>
                    </div>
                    {showsMoney && (
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <p className="text-right text-xs text-foreground/70">
                          <span className="sr-only">{`${t("table.market")}: `}</span>
                          {entry.marketPrice != null ? format(entry.marketPrice) : "-"}
                        </p>
                        {usesOffers &&
                          (editsOffers && isMobile ? (
                            <Button
                              variant="ghost"
                              className="-mr-2 font-medium tabular-nums"
                              aria-expanded={editingScanId === entry.scanId}
                              aria-label={[
                                entry.offer != null ? format(entry.offer) : MISSING_PRICE_TEXT,
                                t("offerEditor.edit", { name: entry.card.name }),
                                ...(entry.hasManualOffer ? [t("offerEditor.manual")] : []),
                              ].join(", ")}
                              onClick={() =>
                                setEditingScanId((current) =>
                                  current === entry.scanId ? null : entry.scanId,
                                )
                              }
                            >
                              {entry.offer != null ? format(entry.offer) : MISSING_PRICE_TEXT}
                              <IconPencil
                                className={entry.hasManualOffer ? "text-primary" : "opacity-40"}
                              />
                            </Button>
                          ) : editsOffers ? (
                            <IntakeOfferEditor card={entry} />
                          ) : (
                            <p className="text-right text-sm font-medium">
                              <span className="sr-only">{`${t("table.offer")}: `}</span>
                              {entry.offer != null ? format(entry.offer) : "-"}
                            </p>
                          ))}
                      </div>
                    )}
                  </div>
                  {editingScanId === entry.scanId && (
                    <IntakeOfferInlineForm
                      card={entry}
                      buylistOffer={buylistOfferFor(entry.marketPrice, buylist)}
                      onCancel={() => setEditingScanId(null)}
                      onSave={(offer) => {
                        setEditingScanId(null);
                        saveOffer({ card: entry, offer });
                      }}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
