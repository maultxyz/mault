import { CardImage } from "@/components/card-image";
import { MissingPrice } from "@/components/missing-price";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SaleChannelLabel } from "@/features/business/components/sale-channel-label";
import { formatDateTime } from "@/features/business/lib/format";
import { intakeLotPath } from "@/lib/constants/business";
import { MOBILE_LIST_CLASS } from "@/lib/constants/nav";
import { catalogCardPath } from "@/lib/constants/search";
import type { SaleMoneyProps, SaleRowProps, SalesReportListProps } from "@/lib/interfaces/business";
import { copyConditionLanguageLabel, formatPriceInCurrency } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

function SaleMoney({ value, currency }: SaleMoneyProps) {
  return value == null ? <MissingPrice /> : <>{formatPriceInCurrency(value, currency)}</>;
}

function SaleCardLabel({ sale }: SaleRowProps) {
  const { t } = useTranslation("business");
  const printing = [sale.setCode?.toUpperCase(), sale.collectorNumber].filter(Boolean).join(" ");
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-medium">{sale.cardName}</span>
      <span className="truncate text-xs text-foreground/70">
        {[printing, copyConditionLanguageLabel(sale), sale.isFoil ? t("table.foil") : null]
          .filter(Boolean)
          .join(" · ")}
      </span>
    </span>
  );
}

function SaleCardLink({ sale }: SaleRowProps) {
  if (!sale.gameKey) return <SaleCardLabel sale={sale} />;
  return (
    <Link
      to={catalogCardPath(sale.gameKey, sale.cardId, "")}
      className="flex w-fit max-w-full min-w-0 rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <SaleCardLabel sale={sale} />
    </Link>
  );
}

function SaleBuyLink({ sale }: SaleRowProps) {
  const { t } = useTranslation("business");
  if (!sale.buyGuid) {
    return (
      <>
        <span aria-hidden="true">-</span>
        <span className="sr-only">{t("sales.noBuy")}</span>
      </>
    );
  }
  return (
    <Link
      to={intakeLotPath(sale.buyGuid)}
      className="truncate max-md:underline max-md:underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {sale.buyName}
    </Link>
  );
}

export function SalesTable({ report, showsCosts }: SalesReportListProps) {
  const { t } = useTranslation("business");
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("sales.columns.soldAt")}</TableHead>
          <TableHead>{t("sales.columns.card")}</TableHead>
          <TableHead className="text-right">{t("sales.columns.salePrice")}</TableHead>
          {showsCosts && (
            <>
              <TableHead className="text-right">{t("sales.columns.cost")}</TableHead>
              <TableHead className="text-right">{t("sales.columns.profit")}</TableHead>
            </>
          )}
          <TableHead>{t("sales.columns.channel")}</TableHead>
          <TableHead>{t("sales.columns.buy")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {report.items.map((sale) => (
          <TableRow key={sale.guid}>
            <TableCell className="whitespace-nowrap text-foreground/70">
              {formatDateTime(sale.soldAt)}
            </TableCell>
            <TableCell className="max-w-72">
              <SaleCardLink sale={sale} />
            </TableCell>
            <TableCell className="text-right tabular-nums">
              <SaleMoney value={sale.salePrice} currency={sale.currency} />
            </TableCell>
            {showsCosts && (
              <>
                <TableCell className="text-right tabular-nums">
                  <SaleMoney value={sale.cost} currency={sale.currency} />
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  <SaleMoney value={sale.profit} currency={sale.currency} />
                </TableCell>
              </>
            )}
            <TableCell>
              <SaleChannelLabel channel={sale.channel} orderGuid={sale.orderGuid} />
            </TableCell>
            <TableCell className="max-w-48">
              <SaleBuyLink sale={sale} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function SalesMobileList({ report, showsCosts }: SalesReportListProps) {
  const { t } = useTranslation("business");
  return (
    <ul className={MOBILE_LIST_CLASS}>
      {report.items.map((sale) => (
        <li key={sale.guid} className="flex items-start gap-3 py-3">
          <span className="aspect-[2.5/3.5] w-11 shrink-0 overflow-hidden rounded-sm">
            <CardImage src={sale.imageUrl ?? undefined} alt="" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <SaleCardLink sale={sale} />
            <span className="truncate text-xs text-foreground/70">
              {formatDateTime(sale.soldAt)}
            </span>
            <span className="truncate text-xs">
              <SaleChannelLabel channel={sale.channel} orderGuid={sale.orderGuid} />
            </span>
            {sale.buyGuid && (
              <span className="truncate text-xs">
                {t("sales.boughtIn")} <SaleBuyLink sale={sale} />
              </span>
            )}
          </span>
          <span className="flex shrink-0 flex-col items-end text-sm tabular-nums">
            <span className="font-medium">
              <SaleMoney value={sale.salePrice} currency={sale.currency} />
            </span>
            {showsCosts && sale.profit != null && (
              <span className="text-xs text-foreground/70">
                {t("sales.profitShort", {
                  value: formatPriceInCurrency(sale.profit, sale.currency),
                })}
              </span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
