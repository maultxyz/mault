import { useCountUp } from "@/hooks/use-count-up";
import { useTypewriter } from "@/hooks/use-typewriter";
import {
  HERO_MATCH_COUNT_UP_MS,
  HERO_READOUT_ROW_STAGGER_MS,
  HERO_READOUT_TYPING_MS_PER_CHARACTER,
} from "@/lib/constants/landing";
import { formatUsd } from "@/lib/format";
import type { HeroScanReadoutProps } from "@/lib/interfaces/landing";
import { cn, matchPercent } from "@/lib/utils";
import { IconSparkles } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

export function HeroScanReadout({ scannedCard, phase, ruleLabel }: HeroScanReadoutProps) {
  const { t } = useTranslation("landing");
  const { t: tBins } = useTranslation("bins");
  const { card, binNumber, isFoil } = scannedCard;
  const isIdentifying = phase !== "feeding";
  const hasRoute = phase === "routing" || phase === "sorted";
  const typedName = useTypewriter(card.name, isIdentifying, HERO_READOUT_TYPING_MS_PER_CHARACTER);
  const countedMatch = useCountUp(matchPercent(card), isIdentifying, HERO_MATCH_COUNT_UP_MS);
  const price = (isFoil ? card.priceFoil : card.price) ?? card.price;
  const identifiedRows = [
    { key: "match", value: `${countedMatch.toFixed(1)}%` },
    { key: "set", value: `${card.set.toUpperCase()} #${card.collectorNumber}` },
    ...(price != null ? [{ key: "price", value: formatUsd(price) }] : []),
  ];

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="min-h-11">
        <p className="text-base font-semibold leading-tight text-balance">
          {typedName}
          {isIdentifying && typedName !== card.name && (
            <span className="ml-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-primary motion-reduce:animate-none" />
          )}
        </p>
        {isFoil && isIdentifying && (
          <p className="mt-1 flex items-center gap-1 text-sm text-foreground/70">
            <IconSparkles className="size-3.5" />
            {t("hero.foil")}
          </p>
        )}
      </div>
      <dl className="flex flex-col text-sm tabular-nums">
        {identifiedRows.map((row, index) => (
          <div
            key={row.key}
            style={{ animationDelay: `${index * HERO_READOUT_ROW_STAGGER_MS}ms` }}
            className={cn(
              "flex items-center justify-between gap-3 border-b py-1.5 first:border-t",
              isIdentifying
                ? "animate-in fade-in slide-in-from-left-2 duration-300 [animation-fill-mode:both] motion-reduce:animate-none"
                : "invisible",
            )}
          >
            <dt className="text-foreground/70">{t(`hero.readout.${row.key}`)}</dt>
            <dd className={cn("font-medium", row.key === "match" && "text-primary")}>{row.value}</dd>
          </div>
        ))}
        <div
          className={cn(
            "mt-2 flex flex-col gap-0.5 rounded-md bg-primary/10 px-2.5 py-2",
            hasRoute
              ? "animate-in fade-in zoom-in-95 duration-300 motion-reduce:animate-none"
              : "invisible",
          )}
        >
          <dt className="text-foreground/70">{t("hero.readout.rule")}</dt>
          <dd className="font-semibold text-primary">
            {ruleLabel} → {tBins("binLabel", { number: binNumber })}
          </dd>
        </div>
      </dl>
    </div>
  );
}
