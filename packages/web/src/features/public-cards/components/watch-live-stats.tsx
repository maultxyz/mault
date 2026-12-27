import { CompactCount, CompactPrice } from "@/components/compact-value";
import { usePriceSource } from "@/hooks/use-price-source";
import { STAT_TILE_GRID_CLASS } from "@/lib/constants/ui";
import type { WatchLiveStatsProps } from "@/lib/interfaces/public-cards";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";

export function WatchLiveStats({ stats, cardCount }: WatchLiveStatsProps) {
  const { t } = useTranslation("scanner");
  const { format } = usePriceSource();
  const figures = [
    { key: "total", label: t("totalCards"), value: <CompactCount value={cardCount} /> },
    {
      key: "unique",
      label: t("unique"),
      value: stats ? <CompactCount value={stats.uniqueCount} /> : "-",
    },
    ...(stats?.hasPricing
      ? [
          {
            key: "value",
            label: t("sessionStatsPanel.value"),
            value: <CompactPrice value={stats.totalValue} />,
          },
        ]
      : []),
  ];
  return (
    <dl className={cn(STAT_TILE_GRID_CLASS, "grid-flow-col auto-cols-fr")}>
      {figures.map((figure) => (
        <div key={figure.key} className="flex min-w-0 flex-col border-l px-3 py-2 first:border-l-0 md:px-2.5 md:py-1.5">
          <dt className="truncate text-xs text-foreground/70">{figure.label}</dt>
          <dd className="text-base font-semibold tabular-nums">{figure.value}</dd>
        </div>
      ))}
      {stats?.mostValuable && (
        <div className="hidden min-w-0 flex-col border-l px-2.5 py-1.5 md:flex">
          <dt className="truncate text-xs text-foreground/70">{t("mostValuable")}</dt>
          <dd className="flex min-w-0 items-baseline gap-1.5 text-control">
            <span className="truncate font-semibold" title={stats.mostValuable.name}>
              {stats.mostValuable.name}
            </span>
            <span className="shrink-0 tabular-nums">{format(stats.mostValuable.price)}</span>
          </dd>
        </div>
      )}
    </dl>
  );
}
