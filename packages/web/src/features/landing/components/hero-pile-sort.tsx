import { Button, buttonVariants } from "@/components/ui/button";
import { DEMO_CARDS, DEMO_CARDS_TOTAL_VALUE } from "@/lib/demo-cards";
import { formatDemoPercent, formatDemoPrice } from "@/lib/demo-format";
import { useInView } from "@/hooks/use-in-view";
import {
  DEMO_SORT_CARD_INTERVAL_MS,
  DEMO_SORT_GOALS,
  DEMO_SORT_START_DELAY_MS,
} from "@/lib/constants/landing";
import type { DemoSortGoal } from "@/lib/interfaces/landing";
import { prefersReducedMotion } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { IconRefresh } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

const valuableCards = DEMO_CARDS.filter(DEMO_SORT_GOALS[0].piles[0].holdsCard);
const valuableShare =
  valuableCards.reduce((sum, card) => sum + card.price, 0) / DEMO_CARDS_TOTAL_VALUE;

export function HeroPileSort() {
  const { t, i18n } = useTranslation("landing");
  const [goal, setGoal] = useState<DemoSortGoal>(DEMO_SORT_GOALS[0]);
  const [sortedCount, setSortedCount] = useState(0);
  const tableRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(tableRef, { observeOnlyUntilFirstVisible: true });
  const isDone = sortedCount === DEMO_CARDS.length;

  useEffect(() => {
    if (!isInView || isDone) return;
    if (prefersReducedMotion()) {
      setSortedCount(DEMO_CARDS.length);
      return;
    }
    const timeoutId = window.setTimeout(
      () => setSortedCount((count) => count + 1),
      sortedCount === 0 ? DEMO_SORT_START_DELAY_MS : DEMO_SORT_CARD_INTERVAL_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [isInView, isDone, sortedCount]);

  const sortWithGoal = (nextGoal: DemoSortGoal) => {
    setGoal(nextGoal);
    setSortedCount(0);
  };

  const sortedCards = DEMO_CARDS.slice(0, sortedCount);
  const valueFound = sortedCards.reduce((sum, card) => sum + card.price, 0);
  const bestFind = sortedCards.reduce(
    (best, card) => (best && best.price >= card.price ? best : card),
    sortedCards.at(0),
  );
  const piles = goal.piles.map((pile) => ({ ...pile, cards: sortedCards.filter(pile.holdsCard) }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <h3 id="pile-goal-heading" className="font-heading text-lg font-semibold tracking-tight">
          {t("hero.question")}
        </h3>
        <div role="group" aria-labelledby="pile-goal-heading" className="flex flex-wrap gap-1.5">
          {DEMO_SORT_GOALS.map((option) => (
            <Button
              key={option.key}
              type="button"
              size="lg"
              variant={option.key === goal.key ? "default" : "secondary"}
              aria-pressed={option.key === goal.key}
              onClick={() => sortWithGoal(option)}
            >
              {t(`hero.goals.${option.key}`)}
            </Button>
          ))}
        </div>
      </div>

      <div
        ref={tableRef}
        className="relative h-[calc(var(--pile-top)+var(--card-width)*1.4+var(--card-step)*8)] overflow-hidden rounded-xl bg-foreground/4 [--card-step:1.1rem] [--card-width:3.1rem] [--pile-top:4.5rem] md:[--card-step:1.45rem] md:[--card-width:7rem] md:[--pile-top:5rem]"
      >
        <ul
          className="absolute inset-0 grid"
          style={{ gridTemplateColumns: `repeat(${piles.length}, minmax(0, 1fr))` }}
        >
          {piles.map((pile) => (
            <li
              key={pile.key}
              className={cn(
                "border-l px-1 pt-3 text-center text-sm transition-opacity duration-300 first:border-l-0 motion-reduce:transition-none",
                pile.cards.length === 0 && "opacity-0",
              )}
            >
              <p className="font-semibold">
                {pile.shortLabel && (
                  <span aria-hidden className="md:hidden">
                    {pile.shortLabel}
                  </span>
                )}
                <span className={cn(pile.shortLabel && "max-md:sr-only")}>
                  {t(`hero.piles.${pile.key}`)}
                </span>
              </p>
              <p className="text-foreground/75 tabular-nums">
                {formatDemoPrice(
                  pile.cards.reduce((sum, card) => sum + card.price, 0),
                  i18n.language,
                  0,
                )}
              </p>
            </li>
          ))}
        </ul>
        {DEMO_CARDS.map((card, index) => {
          const pileIndex = goal.piles.findIndex((pile) => pile.holdsCard(card));
          const positionInPile = DEMO_CARDS.slice(0, index).filter(
            goal.piles[pileIndex].holdsCard,
          ).length;
          const isSorted = index < sortedCount;
          return (
            <img
              key={card.id}
              src={card.image}
              alt=""
              width={146}
              height={204}
              className="absolute aspect-5/7 w-(--card-width) -translate-x-1/2 rounded-md object-cover shadow-md transition-[left,top,rotate] duration-700 ease-out-soft motion-reduce:transition-none md:rounded-lg"
              style={
                isSorted
                  ? {
                      left: `${((pileIndex + 0.5) / goal.piles.length) * 100}%`,
                      top: `calc(var(--pile-top) + var(--card-step) * ${positionInPile} - 0.5rem)`,
                      rotate: "0deg",
                      zIndex: DEMO_CARDS.length + index,
                    }
                  : {
                      left: `${12 + ((index * 37) % 77)}%`,
                      top: `${4 + ((index * 53) % 50)}%`,
                      rotate: `${((index * 47) % 60) - 30}deg`,
                      zIndex: DEMO_CARDS.length - index,
                    }
              }
            />
          );
        })}
      </div>

      <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-10">
        <dl className="contents">
          <div className="flex min-w-40 flex-col-reverse justify-end">
            <dt className="text-sm text-foreground/75">
              {t("hero.valueFound", { count: sortedCount })}
            </dt>
            <dd className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
              {formatDemoPrice(valueFound, i18n.language)}
            </dd>
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <dt className="text-sm text-foreground/75">{t("hero.bestFind")}</dt>
            <dd className="min-h-6 truncate text-base font-semibold">
              {bestFind && `${bestFind.name}, ${formatDemoPrice(bestFind.price, i18n.language)}`}
            </dd>
            <dd
              aria-live="polite"
              aria-atomic="true"
              className={cn(
                "min-h-10 text-base text-foreground/75 transition-opacity duration-500 max-sm:min-h-20 motion-reduce:transition-none",
                !isDone && "opacity-0",
              )}
            >
              {isDone &&
                t("hero.concentration", {
                  count: valuableCards.length,
                  percent: formatDemoPercent(valuableShare, i18n.language),
                })}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap gap-1.5 sm:col-span-2 lg:col-span-1">
          <Link
            to="/auth/sign-up"
            className={cn(buttonVariants({ variant: "default", size: "marketing-lg" }))}
          >
            {t("hero.cta")}
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="marketing-lg"
            aria-label={t("hero.replay")}
            title={t("hero.replay")}
            disabled={!isDone}
            onClick={() => sortWithGoal(goal)}
          >
            <IconRefresh aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  );
}
