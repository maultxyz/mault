import { demoCard } from "@/lib/demo-cards";
import { formatDemoPrice } from "@/lib/demo-format";
import type { DemoTradeSideProps } from "@/lib/interfaces/landing";
import { cn } from "@/lib/utils";
import { IconCheck } from "@tabler/icons-react";
import { useId } from "react";
import { useTranslation } from "react-i18next";

export function DemoTradeSide({ label, cardIds, selectedCardIds, onToggle }: DemoTradeSideProps) {
  const { i18n } = useTranslation("landing");
  const headingId = useId();
  const total = cardIds
    .filter((cardId) => selectedCardIds.has(cardId))
    .reduce((sum, cardId) => sum + demoCard(cardId).price, 0);

  return (
    <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:justify-between lg:gap-6">
      <div className="flex items-baseline justify-between gap-3 lg:flex-col lg:justify-start lg:gap-1">
        <h4 id={headingId} className="text-base font-medium">
          {label}
        </h4>
        <span className="text-lg font-semibold tabular-nums">
          {formatDemoPrice(total, i18n.language)}
        </span>
      </div>
      <div role="group" aria-labelledby={headingId} className="grid grid-cols-3 gap-2 lg:w-3/5 lg:gap-3">
        {cardIds.map((cardId) => {
          const card = demoCard(cardId);
          const isSelected = selectedCardIds.has(cardId);
          return (
            <button
              key={cardId}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(cardId)}
              className="group flex flex-col gap-1.5 rounded-md text-center text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <span
                className={cn(
                  "relative rounded-md ring-offset-2 ring-offset-background",
                  isSelected && "ring-2 ring-primary",
                )}
              >
                <img
                  src={card.image}
                  alt={card.name}
                  loading="lazy"
                  className={cn(
                    "aspect-5/7 w-full rounded-md object-cover transition-opacity motion-reduce:transition-none",
                    !isSelected && "opacity-50 group-hover:opacity-80",
                  )}
                />
                {isSelected && (
                  <IconCheck
                    aria-hidden
                    className="absolute top-1.5 right-1.5 size-5 rounded-full bg-primary p-0.5 text-primary-foreground"
                    stroke={3}
                  />
                )}
              </span>
              <span className="tabular-nums">{formatDemoPrice(card.price, i18n.language)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
