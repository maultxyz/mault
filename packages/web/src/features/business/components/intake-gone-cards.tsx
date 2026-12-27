import { CardThumbnail } from "@/components/card-thumbnail";
import { ListPagination } from "@/components/list-pagination";
import { LoadErrorCallout } from "@/components/load-error-callout";
import { MissingPrice } from "@/components/missing-price";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { intakeGoneCardsQueryOptions } from "@/features/business/api/business";
import { SaleChannelLabel } from "@/features/business/components/sale-channel-label";
import { formatDay } from "@/features/business/lib/format";
import { FoilFinishBadge } from "@/features/cards/components/foil-finish-badge";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import type {
  IntakeGoneCardProps,
  IntakeGoneCardsProps,
  IntakeGoneMoneyProps,
} from "@/lib/interfaces/business";
import { toServerPagination } from "@/lib/pagination";
import { copyConditionLanguageLabel, formatPriceInCurrency, type IntakeGoneCard } from "@magic-vault/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const imageOf = (card: IntakeGoneCard) => ({ small: card.imageUrl ?? "", normal: card.imageUrl ?? "" });

const printingOf = (card: IntakeGoneCard) =>
  [card.setCode?.toUpperCase(), card.collectorNumber].filter(Boolean).join(" ");

function GoneMoney({ value, currency }: IntakeGoneMoneyProps) {
  if (value === null || currency === null) return <MissingPrice />;
  return <>{formatPriceInCurrency(value, currency)}</>;
}

function GoneReason({ card }: IntakeGoneCardProps) {
  const { t } = useTranslation("business");
  return (
    <>
      <span className="block">
        {t(`intake.gone.reasons.${card.reason}`)}
        {card.soldThrough && (
          <>
            {" · "}
            <SaleChannelLabel channel={card.soldThrough} orderGuid={card.orderGuid} />
          </>
        )}
      </span>
      {card.goneAt && (
        <span className="block text-xs text-foreground/70">{formatDay(card.goneAt)}</span>
      )}
    </>
  );
}

export function IntakeGoneCards({ lotGuid, showsCosts }: IntakeGoneCardsProps) {
  const { t } = useTranslation("business");
  const isMobile = useIsMobile();
  const [page, setPage] = useState(1);
  const { data, isError, refetch } = useQuery(intakeGoneCardsQueryOptions(lotGuid, page));

  if (!data) {
    return isError ? (
      <LoadErrorCallout message={t("intake.gone.loadFailed")} onRetry={() => void refetch()} />
    ) : null;
  }
  if (data.total === 0 && data.unrecordedCount === 0) return null;
  const pagination = toServerPagination(data, setPage);

  return (
    <section className="flex flex-col gap-2" aria-labelledby="intake-gone-heading">
      <div>
        <h3 id="intake-gone-heading" className="font-heading text-sm font-semibold">
          {t("intake.gone.heading", { count: data.total + data.unrecordedCount })}
        </h3>
        {data.unrecordedCount > 0 && (
          <p className="max-w-prose text-xs text-foreground/70">
            {t("intake.gone.unrecorded", { count: data.unrecordedCount })}
          </p>
        )}
      </div>
      {data.total > 0 &&
        (isMobile ? (
          <ul className={MOBILE_LIST_CLASS}>
            {data.items.map((card) => (
              <li key={card.key} className="flex items-start gap-3 py-3">
                <CardThumbnail image={imageOf(card)} className="w-11" />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{card.cardName}</span>
                  <span className="truncate text-xs text-foreground/70">
                    {[
                      printingOf(card),
                      copyConditionLanguageLabel(card),
                      card.isFoil ? t("table.foil") : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="text-xs">
                    <GoneReason card={card} />
                  </span>
                </span>
                {card.salePrice !== null && (
                  <span className="shrink-0 text-sm font-medium tabular-nums">
                    <GoneMoney value={card.salePrice} currency={card.saleCurrency} />
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("table.card")}</TableHead>
                <TableHead>{t("table.condition")}</TableHead>
                <TableHead>{t("intake.gone.whatHappened")}</TableHead>
                {showsCosts && (
                  <>
                    <TableHead className="text-right">{t("table.cost")}</TableHead>
                    <TableHead className="text-right">{t("sales.columns.salePrice")}</TableHead>
                  </>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((card) => (
                <TableRow key={card.key}>
                  <TableCell className="max-w-80">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <CardThumbnail image={imageOf(card)} previewName={card.cardName} />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{card.cardName}</span>
                        <span className="flex min-w-0 items-center gap-1 text-xs text-foreground/70">
                          <span className="truncate">{printingOf(card)}</span>
                          {card.isFoil && <FoilFinishBadge />}
                        </span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell>{copyConditionLanguageLabel(card)}</TableCell>
                  <TableCell>
                    <GoneReason card={card} />
                  </TableCell>
                  {showsCosts && (
                    <>
                      <TableCell className="text-right tabular-nums">
                        <GoneMoney value={card.acquisitionCost} currency={card.costCurrency} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {card.reason === "sold" && (
                          <GoneMoney value={card.salePrice} currency={card.saleCurrency} />
                        )}
                      </TableCell>
                    </>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}
      <ListPagination alignsEnd pagination={pagination} />
    </section>
  );
}
