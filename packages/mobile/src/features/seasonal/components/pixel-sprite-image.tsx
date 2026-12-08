import { spritePixelRuns } from "@magic-vault/shared";
import { useMemo } from "react";
import Svg, { Rect } from "react-native-svg";
import type { PixelSpriteImageProps } from "@/lib/interfaces/seasonal";

export function PixelSpriteImage({ sprite, pixelSize }: PixelSpriteImageProps) {
  const pixelRuns = useMemo(() => spritePixelRuns(sprite), [sprite]);
  return (
    <Svg width={pixelRuns.width * pixelSize} height={pixelRuns.height * pixelSize}>
      {pixelRuns.runs.map((run) => (
        <Rect
          key={`${run.x}-${run.y}`}
          x={run.x * pixelSize}
          y={run.y * pixelSize}
          width={run.width * pixelSize}
          height={pixelSize}
          fill={run.color}
        />
      ))}
    </Svg>
  );
}
