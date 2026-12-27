import { MissingPrice } from "@/components/missing-price";
import { SettingsSection } from "@/components/settings-section";
import { useBusinessAccess } from "@/features/business/api/use-business";
import { formatShortDay } from "@/features/business/lib/business-overview";
import {
  BUSINESS_OVERVIEW_PANEL_LINK_CLASS,
  SALES_PATH,
  salesSearchPath,
} from "@/lib/constants/business";
import type { BusinessRecentSalesProps } from "@/lib/interfaces/business";
import { formatPriceInCurrency } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function BusinessRecentSales({ sales }: BusinessRecentSalesProps) {
  const { t, i18n } = useTranslation("business");
  const { access } = useBusinessAccess();
  return (
    <SettingsSection
      heading={t("overview.recentSales.title")}
      action={
        <Link
          to={SALES_PATH}
          className={BUSINESS_OVERVIEW_PANEL_LINK_CLASS}
        >
          {t("overview.recentSales.all")}
        </Link>
      }
    >
      {sales.length === 0 ? (
        <p className="text-sm text-foreground/70">{t("overview.recentSales.empty")}</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {sales.map((sale) => (
            <li key={sale.guid} className="flex items-start justify-between gap-3 py-1.5 first:pt-0 last:pb-0">
              <span className="flex min-w-0 flex-col">
                <Link
                  to={salesSearchPath(sale.cardName)}
                  className="truncate rounded-sm text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {sale.cardName}
                </Link>
                <span className="truncate text-xs text-foreground/70">
                  {[
                    [sale.setCode?.toUpperCase(), sale.collectorNumber].filter(Boolean).join(" "),
                    sale.condition,
                    sale.isFoil ? t("table.foil") : null,
                    sale.salesChannel ? t(`salesChannels.names.${sale.salesChannel}`) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                {access?.canViewCosts && (
                  <span className="text-sm font-medium tabular-nums">
                    {sale.salePrice === null ? (
                      <MissingPrice />
                    ) : (
                      formatPriceInCurrency(sale.salePrice, sale.currency)
                    )}
                  </span>
                )}
                <time dateTime={sale.soldAt} className="text-xs text-foreground/70">
                  {formatShortDay(new Date(sale.soldAt), i18n.language)}
                </time>
              </span>
            </li>
          ))}
        </ul>
      )}
    </SettingsSection>
  );
}
