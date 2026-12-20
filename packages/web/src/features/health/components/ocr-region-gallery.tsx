import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getSampleCard } from "@/features/cards/api/card-search";
import { OcrRegionOverlay } from "@/features/cards/components/ocr-region-overlay";
import { gameCoverageQueryOptions } from "@/features/games/api/games";
import type { OcrRegionTileProps } from "@/lib/interfaces/health";
import { SettingsSection } from "@/components/settings-section";
import {
  printingMarkRegionsFor,
  syncedOcrRegionGames,
} from "@magic-vault/shared";
import { IconArrowsShuffle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

function percent(value: number) {
  return Math.round(value * 1000) / 10;
}

function OcrRegionTile({ gameKey, name, lang, regions }: OcrRegionTileProps) {
  const { t } = useTranslation("health");
  const { t: tCards } = useTranslation("cards");
  const [sampleIndex, setSampleIndex] = useState(0);
  const sample = useQuery({
    queryKey: ["ocr-sample-card", gameKey, lang, sampleIndex],
    queryFn: () =>
      getSampleCard(gameKey, lang, sampleIndex).then((r) => r.data ?? null),
    staleTime: Infinity,
  });
  const card = sample.data;
  const imageUrl = card?.image?.normal ?? card?.image?.small;
  const printingMarks = printingMarkRegionsFor(gameKey, card);

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-medium">{name}</p>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("ocrRegions.anotherCard")}
          title={t("ocrRegions.anotherCard")}
          disabled={sample.isFetching}
          onClick={() => setSampleIndex((i) => i + 1)}
        >
          <IconArrowsShuffle />
        </Button>
      </div>
      <div className="relative mb-3 aspect-[2.5/3.5] w-full rounded-lg bg-muted">
        {sample.isLoading && (
          <Skeleton className="absolute inset-0 rounded-lg" />
        )}
        {imageUrl && (
          <img
            src={imageUrl}
            alt={card?.name ?? ""}
            loading="lazy"
            className="absolute inset-0 h-full w-full rounded-lg object-fill"
          />
        )}
        <OcrRegionOverlay
          regions={regions}
          printingMarks={printingMarks}
          showLabels
        />
      </div>
      {card && (
        <p className="truncate text-2xs text-foreground/70">
          {t("ocrRegions.sample", {
            name: card.name,
            set: card.set.toUpperCase(),
            number: card.collectorNumber,
          })}
        </p>
      )}
      <ul className="flex flex-col gap-1 text-2xs text-foreground/70">
        {regions.map((region, i) => (
          <li key={`${region.field}-${i}`} className="flex flex-col">
            <span className="font-medium text-foreground">
              {tCards(`cardDetailPanel.ocrFields.${region.field}`)}
              {region.fallback && ` · ${t("ocrRegions.fallback")}`}
              {region.multiline && ` · ${t("ocrRegions.multiline")}`}
            </span>
            <span className="tabular-nums">
              {t("ocrRegions.coords", {
                x: percent(region.x),
                y: percent(region.y),
                width: percent(region.width),
                height: percent(region.height),
              })}
            </span>
          </li>
        ))}
        {printingMarks.map((mark) => (
          <li key={mark.key} className="flex flex-col">
            <span className="font-medium text-foreground">
              {tCards(`cardDetailPanel.printingMarks.${mark.key}`)}
              {` · ${t("ocrRegions.printingMark")}`}
            </span>
            <span className="tabular-nums">
              {t("ocrRegions.coords", {
                x: percent(mark.x),
                y: percent(mark.y),
                width: percent(mark.width),
                height: percent(mark.height),
              })}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OcrRegionGallery() {
  const { t } = useTranslation("health");
  const { data: coverage = [] } = useQuery(gameCoverageQueryOptions);
  const games = syncedOcrRegionGames(coverage);
  if (games.length === 0) return null;

  return (
    <SettingsSection
      heading={t("ocrRegions.heading")}
      description={t("ocrRegions.description")}
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
        {games.map((game) => (
          <OcrRegionTile
            key={game.key}
            gameKey={game.key}
            name={game.name}
            lang={game.lang}
            regions={game.regions}
          />
        ))}
      </div>
    </SettingsSection>
  );
}
