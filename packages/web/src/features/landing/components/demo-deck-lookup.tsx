import { Button } from "@/components/ui/button";
import { demoCard } from "@/lib/demo-cards";
import { DEMO_DECKS, DEMO_STORAGE_BOXES } from "@/lib/constants/landing";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

export function DemoDeckLookup() {
  const { t } = useTranslation("landing");
  const [deck, setDeck] = useState(DEMO_DECKS[0]);
  const ownedCards = deck.cards.filter((card) => card.boxKey);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h4 id="demo-deck-heading" className="text-base font-medium">
          {t("features.demo.chooseDeck")}
        </h4>
        <div role="group" aria-labelledby="demo-deck-heading" className="flex flex-wrap gap-1.5">
          {DEMO_DECKS.map((option) => (
            <Button
              key={option.key}
              type="button"
              size="lg"
              variant={option.key === deck.key ? "default" : "secondary"}
              aria-pressed={option.key === deck.key}
              onClick={() => setDeck(option)}
            >
              {t(`features.demo.decks.${option.key}`)}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
        <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-6">
          {deck.cards.map((deckCard) => {
            const card = demoCard(deckCard.cardId);
            return (
              <li
                key={`${deck.key}-${card.id}`}
                className="flex flex-col gap-1.5 text-center text-sm animate-in fade-in duration-300 motion-reduce:animate-none"
              >
                <img
                  src={card.image}
                  alt={card.name}
                  loading="lazy"
                  className={cn(
                    "aspect-5/7 w-full rounded-md object-cover",
                    !deckCard.boxKey && "opacity-35 grayscale",
                  )}
                />
                <span className={cn("text-balance", !deckCard.boxKey && "text-foreground/75")}>
                  {deckCard.boxKey
                    ? t("features.demo.cardLocation", {
                        box: t(`features.demo.boxes.${deckCard.boxKey}`),
                        position: deckCard.position,
                      })
                    : t("features.demo.notStored")}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex min-w-0 flex-col justify-between gap-5">
          <p
            role="status"
            className="font-heading text-2xl font-semibold tracking-tight text-balance md:text-3xl"
          >
            {ownedCards.length === deck.cards.length
              ? t("features.demo.allOwned")
              : t("features.demo.ownedCount", {
                  owned: ownedCards.length,
                  total: deck.cards.length,
                })}
          </p>
          <ul className="flex flex-col gap-4">
            {DEMO_STORAGE_BOXES.map((box) => (
              <li key={box.key} className="flex flex-col gap-1.5">
                <p className="flex justify-between gap-3 text-sm">
                  <span className="font-medium">{t(`features.demo.boxes.${box.key}`)}</span>
                  <span className="text-foreground/75 tabular-nums">
                    {t("features.demo.boxCount", { count: box.cardCount })}
                  </span>
                </p>
                <div aria-hidden className="demo-card-box relative h-9 rounded-sm border">
                  {ownedCards
                    .filter((card) => card.boxKey === box.key)
                    .map((card) => (
                      <span
                        key={card.cardId}
                        className="absolute -inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-primary ring-2 ring-background animate-in fade-in slide-in-from-top-2 duration-300 motion-reduce:animate-none"
                        style={{ left: `${((card.position ?? 0) / box.cardCount) * 100}%` }}
                      />
                    ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
