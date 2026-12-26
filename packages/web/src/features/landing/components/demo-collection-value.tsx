import { Slider } from "@/components/ui/slider";
import { demoCard } from "@/lib/demo-cards";
import { formatDemoPrice } from "@/lib/demo-format";
import {
  DEMO_CHART_HEIGHT,
  DEMO_CHART_WIDTH,
  DEMO_COLLECTION_VALUE_HISTORY,
  DEMO_TOP_CARD_IDS,
} from "@/lib/constants/landing";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const lastDayIndex = DEMO_COLLECTION_VALUE_HISTORY.length - 1;
const lowestValue = Math.min(...DEMO_COLLECTION_VALUE_HISTORY);
const highestValue = Math.max(...DEMO_COLLECTION_VALUE_HISTORY);
const chartPoints = DEMO_COLLECTION_VALUE_HISTORY.map((value, index) => ({
  x: (index / lastDayIndex) * DEMO_CHART_WIDTH,
  y:
    DEMO_CHART_HEIGHT -
    ((value - lowestValue) / (highestValue - lowestValue)) * (DEMO_CHART_HEIGHT - 8) -
    4,
}));

function svgPoints(points: typeof chartPoints): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}

export function DemoCollectionValue() {
  const { t, i18n } = useTranslation("landing");
  const [dayIndex, setDayIndex] = useState(lastDayIndex);
  const value = DEMO_COLLECTION_VALUE_HISTORY[dayIndex];
  const change = value - DEMO_COLLECTION_VALUE_HISTORY[0];
  const daysAgo = lastDayIndex - dayIndex;
  const dayText = daysAgo === 0 ? t("features.demo.today") : t("features.demo.daysAgo", { count: daysAgo });
  const shownPoints = chartPoints.slice(0, dayIndex + 1);
  const changeText = `${change >= 0 ? "+" : "-"}${formatDemoPrice(Math.abs(change), i18n.language)}`;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm text-foreground/75">
          {t("features.demo.collectionValue")}, {dayText}
        </p>
        <p className="font-heading text-3xl font-semibold tracking-tight tabular-nums">
          {formatDemoPrice(value, i18n.language)}
        </p>
        <p className="text-base text-foreground/75 tabular-nums">
          {t("features.demo.sinceStart", { change: changeText })}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <svg
          viewBox={`0 0 ${DEMO_CHART_WIDTH} ${DEMO_CHART_HEIGHT}`}
          preserveAspectRatio="none"
          className="h-24 w-full overflow-visible"
          role="img"
          aria-label={t("features.demo.valueHistory")}
        >
          <polyline
            points={svgPoints(chartPoints)}
            fill="none"
            className="stroke-border"
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
          <polygon
            points={`0,${DEMO_CHART_HEIGHT} ${svgPoints(shownPoints)} ${chartPoints[dayIndex].x},${DEMO_CHART_HEIGHT}`}
            className="fill-primary/10"
          />
          <polyline
            points={svgPoints(shownPoints)}
            fill="none"
            className="stroke-primary"
            strokeWidth={2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <Slider
          aria-label={t("features.demo.chooseDay")}
          getAriaValueText={() => `${dayText}, ${formatDemoPrice(value, i18n.language)}`}
          min={0}
          max={lastDayIndex}
          value={dayIndex}
          onValueChange={setDayIndex}
        />
      </div>
      <div>
        <h4 className="mb-2 text-base font-medium">{t("features.demo.topCards")}</h4>
        <ul className="divide-y border-y">
          {DEMO_TOP_CARD_IDS.map((cardId) => {
            const card = demoCard(cardId);
            return (
              <li key={cardId} className="flex items-center gap-3 py-2 text-base">
                <img
                  src={card.image}
                  alt=""
                  loading="lazy"
                  className="aspect-5/7 w-9 shrink-0 rounded-sm object-cover"
                />
                <span className="min-w-0 flex-1 truncate font-medium">{card.name}</span>
                <span className="font-semibold tabular-nums">
                  {formatDemoPrice(card.price, i18n.language)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
