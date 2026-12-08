import type { PixelSprite } from "@magic-vault/shared";
import type { CSSProperties } from "react";

export interface PixelSpriteImageProps {
  sprite: PixelSprite;
  pixelSize: number;
  className?: string;
  style?: CSSProperties;
}

export interface SeasonalGarland {
  segments: readonly PixelSprite[];
}

export interface SeasonalGarlandStripProps {
  className?: string;
}

export interface SeasonalAccentProps {
  className?: string;
}
