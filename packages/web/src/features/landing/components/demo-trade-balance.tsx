import { DemoTradeSide } from "@/features/landing/components/demo-trade-side";
import { demoCard } from "@/lib/demo-cards";
import { formatDemoPrice } from "@/lib/demo-format";
import {
  DEMO_TRADE_EVEN_WITHIN_USD,
  DEMO_TRADE_GET_CARD_IDS,
  DEMO_TRADE_GIVE_CARD_IDS,
} from "@/lib/constants/landing";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function selectedValue(cardIds: readonly string[], selected: ReadonlySet<string>): number {
  return cardIds
    .filter((cardId) => selected.has(cardId))
    .reduce((sum, cardId) => sum + demoCard(cardId).price, 0);
}

export function DemoTradeBalance() {
  const { t, i18n } = useTranslation("landing");
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set([DEMO_TRADE_GIVE_CARD_IDS[0], DEMO_TRADE_GET_CARD_IDS[0]]),
  );
  const balance =
    selectedValue(DEMO_TRADE_GET_CARD_IDS, selected) -
    selectedValue(DEMO_TRADE_GIVE_CARD_IDS, selected);
  const amount = formatDemoPrice(Math.abs(balance), i18n.language);

  const toggleCard = (cardId: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(cardId)) next.add(cardId);
      return next;
    });
  };

  const verdict =
    selected.size === 0
      ? t("features.demo.tradeEmpty")
      : Math.abs(balance) <= DEMO_TRADE_EVEN_WITHIN_USD
        ? t("features.demo.tradeEven")
        : balance > 0
          ? t("features.demo.tradeAhead", { amount })
          : t("features.demo.tradeBehind", { amount });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-1">
        <DemoTradeSide
          label={t("features.demo.give")}
          cardIds={DEMO_TRADE_GIVE_CARD_IDS}
          selectedCardIds={selected}
          onToggle={toggleCard}
        />
        <DemoTradeSide
          label={t("features.demo.get")}
          cardIds={DEMO_TRADE_GET_CARD_IDS}
          selectedCardIds={selected}
          onToggle={toggleCard}
        />
      </div>
      <p
        role="status"
        className="border-t pt-4 font-heading text-2xl font-semibold tracking-tight text-balance"
      >
        {verdict}
      </p>
    </div>
  );
}
