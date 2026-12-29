import { Progress } from "@/components/ui/progress";
import { usePriceSource } from "@/hooks/use-price-source";
import { raritySwatch } from "@/lib/card-swatches";
import { SET_STATS_ROW_CLASS } from "@/lib/constants/set-completion";
import type { SetRarityProgressProps } from "@/lib/interfaces/set-completion";
import { cn } from "@/lib/utils";
import { rarityLabel } from "@magic-vault/shared";
import { useTranslation } from "react-i18next";

export function SetRarityProgress({ completion, gameKey, onShowMissing }: SetRarityProgressProps) {
  const { t } = useTranslation("collections");
  const { format } = usePriceSource();
  const { rarity, ownedCount, cardCount, missingPrice } = completion;
  const isComplete = ownedCount === cardCount;
  const content = (
    <>
      <span className="flex items-center gap-1.5 text-xs tabular-nums">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full border border-border"
          style={{ backgroundColor: raritySwatch(rarity, gameKey).bg }}
        />
        <span className="min-w-0 truncate font-medium">
          {rarity ? rarityLabel(rarity) : t("setCompletion.noRarity")}
        </span>
        <span className="shrink-0 text-foreground/70">
          {t("setCompletion.progress", { owned: ownedCount, total: cardCount })}
        </span>
        <span className="ml-auto shrink-0 text-foreground/70">
          {isComplete
            ? t("setCompletion.status.complete")
            : missingPrice > 0 && t("setCompletion.stats.toFinish", { price: format(missingPrice) })}
        </span>
      </span>
      <Progress value={ownedCount} max={cardCount} decorative />
    </>
  );
  if (isComplete || !rarity) return <div className="flex flex-col gap-1 py-1.5">{content}</div>;
  return (
    <button
      type="button"
      className={cn(SET_STATS_ROW_CLASS, "flex-col gap-1")}
      onClick={() => onShowMissing(rarity)}
    >
      {content}
      <span className="sr-only">{t("setCompletion.stats.showMissing")}</span>
    </button>
  );
}
