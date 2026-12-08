import { scanGiftRevealHalfOutline, spritePixelRuns } from "@magic-vault/shared";
import { useId, useMemo } from "react";
import Svg, { ClipPath, Defs, G, Pattern, Polygon, Rect } from "react-native-svg";
import {
  SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE,
  SCAN_GIFT_WRAP_RIBBON_SHADE_WIDTH,
  SCAN_GIFT_WRAP_RIBBON_WIDTH,
} from "@/lib/constants/scan-gift-reveal";
import type { PixelPatternHalfProps } from "@/lib/interfaces/seasonal";

export function PixelPatternHalf({ revealTheme, side, width, height }: PixelPatternHalfProps) {
  const idPrefix = useId();
  const patternId = `${idPrefix}-paper`;
  const clipId = `${idPrefix}-clip`;
  const { paper, ribbon, seam } = revealTheme;
  const paperRuns = useMemo(() => spritePixelRuns(paper), [paper]);
  const outline = scanGiftRevealHalfOutline(seam, side)
    .map(([x, y]) => `${x * width},${y * height}`)
    .join(" ");
  const tileWidth = paperRuns.width * SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE;
  const tileHeight = paperRuns.height * SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE;
  return (
    <Svg width={width} height={height}>
      <Defs>
        <Pattern id={patternId} width={tileWidth} height={tileHeight} patternUnits="userSpaceOnUse">
          {paperRuns.runs.map((run) => (
            <Rect
              key={`${run.x}-${run.y}`}
              x={run.x * SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE}
              y={run.y * SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE}
              width={run.width * SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE}
              height={SCAN_GIFT_WRAP_PAPER_PIXEL_SIZE}
              fill={run.color}
            />
          ))}
        </Pattern>
        <ClipPath id={clipId}>
          <Polygon points={outline} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clipId})`}>
        <Rect width={width} height={height} fill={`url(#${patternId})`} />
        {ribbon ? (
          <>
            <Rect
              x={0}
              y={(height - SCAN_GIFT_WRAP_RIBBON_WIDTH) / 2}
              width={width}
              height={SCAN_GIFT_WRAP_RIBBON_WIDTH}
              fill={ribbon.color}
            />
            <Rect
              x={0}
              y={(height + SCAN_GIFT_WRAP_RIBBON_WIDTH) / 2 - SCAN_GIFT_WRAP_RIBBON_SHADE_WIDTH}
              width={width}
              height={SCAN_GIFT_WRAP_RIBBON_SHADE_WIDTH}
              fill={ribbon.shade}
            />
            <Rect
              x={(width - SCAN_GIFT_WRAP_RIBBON_WIDTH) / 2}
              y={0}
              width={SCAN_GIFT_WRAP_RIBBON_WIDTH}
              height={height}
              fill={ribbon.color}
            />
            <Rect
              x={(width + SCAN_GIFT_WRAP_RIBBON_WIDTH) / 2 - SCAN_GIFT_WRAP_RIBBON_SHADE_WIDTH}
              y={0}
              width={SCAN_GIFT_WRAP_RIBBON_SHADE_WIDTH}
              height={height}
              fill={ribbon.shade}
            />
          </>
        ) : null}
      </G>
    </Svg>
  );
}
