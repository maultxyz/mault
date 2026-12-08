import type { PixelSprite, ScanGiftRevealTheme } from "@magic-vault/shared";

export interface PixelSpriteImageProps {
  sprite: PixelSprite;
  pixelSize: number;
}

export interface PixelPatternHalfProps {
  revealTheme: ScanGiftRevealTheme;
  side: "left" | "right";
  width: number;
  height: number;
}
