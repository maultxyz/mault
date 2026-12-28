import { PRICE_CHANGE_TEXT_CLASS } from "@/lib/constants/business";
import { formatPercent } from "@/features/business/lib/format";
import type { BusinessOverviewTileValueProps } from "@/lib/interfaces/business";
import { cn } from "@/lib/utils";
import { percentChange } from "@magic-vault/shared";
import { IconArrowDownRight, IconArrowRight, IconArrowUpRight } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function BusinessOverviewTileValue({
  value,
  previous,
  previousText,
  children,
}: BusinessOverviewTileValueProps) {
  const { t } = useTranslation("business");
  if (previous == null) return children;
  const change = percentChange(value, previous);
  const direction = !change ? "flat" : change > 0 ? "up" : "down";
  const ChangeIcon =
    direction === "up" ? IconArrowUpRight : direction === "down" ? IconArrowDownRight : IconArrowRight;
  const percent = formatPercent(Math.abs(change ?? 0) / 100);
  return (
    <>
      {children}
      <span className="flex flex-wrap items-center gap-x-1 text-2xs font-normal">
        {change !== null && (
          <span
            className={cn("inline-flex items-center gap-px font-medium", PRICE_CHANGE_TEXT_CLASS[direction])}
          >
            <ChangeIcon aria-hidden className="size-3" />
            <span aria-hidden>{percent}</span>
            <span className="sr-only">{t(`overview.tiles.${direction}`, { percent })}</span>
          </span>
        )}
        <span className="text-foreground/70">{t("overview.tiles.before", { value: previousText })}</span>
      </span>
    </>
  );
}
