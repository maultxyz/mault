import { Slider } from "@/components/ui/slider";
import { DEMO_CARDS, DEMO_CARDS_TOTAL_VALUE } from "@/lib/demo-cards";
import { formatDemoPercent, formatDemoPrice } from "@/lib/demo-format";
import {
  DEMO_THRESHOLD_BIN,
  DEMO_THRESHOLD_DEFAULT_USD,
  DEMO_THRESHOLD_MAX_USD,
  DEMO_THRESHOLD_MIN_USD,
} from "@/lib/constants/landing";
import { cn } from "@/lib/utils";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

export function DemoValueThreshold() {
  const { t, i18n } = useTranslation("landing");
  const labelId = useId();
  const [threshold, setThreshold] = useState(DEMO_THRESHOLD_DEFAULT_USD);
  const pulledCards = DEMO_CARDS.filter((card) => card.price >= threshold);
  const pulledValue = pulledCards.reduce((sum, card) => sum + card.price, 0);
  const thresholdText = formatDemoPrice(threshold, i18n.language, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span id={labelId} className="text-base font-medium">
            {t("features.demo.thresholdLabel")}
          </span>
          <span className="font-heading text-2xl font-semibold tracking-tight tabular-nums">
            {thresholdText}
          </span>
        </div>
        <Slider
          aria-labelledby={labelId}
          getAriaValueText={() => thresholdText}
          min={DEMO_THRESHOLD_MIN_USD}
          max={DEMO_THRESHOLD_MAX_USD}
          value={threshold}
          onValueChange={setThreshold}
        />
      </div>
      <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-9">
        {DEMO_CARDS.map((card) => (
          <img
            key={card.id}
            src={card.image}
            alt=""
            loading="lazy"
            className={cn(
              "aspect-5/7 w-full rounded-sm object-cover transition-[opacity,scale,filter] duration-300 motion-reduce:transition-none",
              card.price < threshold && "scale-90 opacity-25 grayscale",
            )}
          />
        ))}
      </div>
      <p role="status" className="text-base">
        <strong className="font-semibold">
          {t("features.demo.thresholdResult", {
            count: pulledCards.length,
            total: DEMO_CARDS.length,
            bin: DEMO_THRESHOLD_BIN,
          })}
        </strong>
        <span className="block text-foreground/75">
          {t("features.demo.thresholdShare", {
            percent: formatDemoPercent(pulledValue / DEMO_CARDS_TOTAL_VALUE, i18n.language),
          })}
        </span>
      </p>
    </div>
  );
}
