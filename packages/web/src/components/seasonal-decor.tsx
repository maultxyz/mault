import { SEASONAL_ACCENT_SPRITES, spritePixelRuns, type PixelRuns } from "@magic-vault/shared";
import {
  SEASONAL_GARLAND_PIXEL_SIZE,
  SEASONAL_GARLAND_STRIP_CLASS,
  SEASONAL_GARLANDS,
} from "@/lib/constants/seasonal";
import type {
  PixelSpriteImageProps,
  SeasonalAccentProps,
  SeasonalGarlandStripProps,
} from "@/lib/interfaces/seasonal";
import { garlandPixelRuns } from "@/lib/seasonal";
import { useSeasonalTheme } from "@/hooks/use-seasonal-decor";
import { cn } from "@/lib/utils";
import { useId, useMemo } from "react";

function PixelRects({ runs }: { runs: PixelRuns["runs"] }) {
  return runs.map((run) => (
    <rect
      key={`${run.x}-${run.y}`}
      x={run.x}
      y={run.y}
      width={run.width}
      height={1}
      fill={run.color}
    />
  ));
}

export function PixelSpriteImage({ sprite, pixelSize, className, style }: PixelSpriteImageProps) {
  const pixelRuns = useMemo(() => spritePixelRuns(sprite), [sprite]);
  return (
    <svg
      aria-hidden
      width={pixelRuns.width * pixelSize}
      height={pixelRuns.height * pixelSize}
      viewBox={`0 0 ${pixelRuns.width} ${pixelRuns.height}`}
      shapeRendering="crispEdges"
      className={className}
      style={style}
    >
      <PixelRects runs={pixelRuns.runs} />
    </svg>
  );
}

export function SeasonalGarlandStrip({ className }: SeasonalGarlandStripProps) {
  const theme = useSeasonalTheme();
  const patternId = useId();
  const pixelRuns = useMemo(() => (theme ? garlandPixelRuns(SEASONAL_GARLANDS[theme]) : null), [theme]);
  if (!pixelRuns) return null;
  const tileWidth = pixelRuns.width * SEASONAL_GARLAND_PIXEL_SIZE;
  const stripHeight = pixelRuns.height * SEASONAL_GARLAND_PIXEL_SIZE;
  return (
    <svg
      aria-hidden
      height={stripHeight}
      shapeRendering="crispEdges"
      className={cn(SEASONAL_GARLAND_STRIP_CLASS, className)}
    >
      <defs>
        <pattern id={patternId} width={tileWidth} height={stripHeight} patternUnits="userSpaceOnUse">
          <g transform={`scale(${SEASONAL_GARLAND_PIXEL_SIZE})`}>
            <PixelRects runs={pixelRuns.runs} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height={stripHeight} fill={`url(#${patternId})`} />
    </svg>
  );
}

export function SeasonalAccent({ className }: SeasonalAccentProps) {
  const theme = useSeasonalTheme();
  const pixelRuns = useMemo(() => (theme ? spritePixelRuns(SEASONAL_ACCENT_SPRITES[theme]) : null), [theme]);
  if (!pixelRuns) return null;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${pixelRuns.width} ${pixelRuns.height}`}
      shapeRendering="crispEdges"
      className={cn("pointer-events-none shrink-0", className)}
    >
      <PixelRects runs={pixelRuns.runs} />
    </svg>
  );
}
