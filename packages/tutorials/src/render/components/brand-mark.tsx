import { BRAND_ICON_STROKE_PATHS, BRAND_ICON_VIEW_BOX } from "@magic-vault/shared";
import { TUTORIAL_COLORS } from "../../lib/constants/tutorial-style";

export function BrandMark({ width, color = TUTORIAL_COLORS.primary }: { width: number; color?: string }) {
  return (
    <svg viewBox={BRAND_ICON_VIEW_BOX} width={width} fill="none" aria-hidden>
      {BRAND_ICON_STROKE_PATHS.map((path) => (
        <path key={path} fill={color} d={path} />
      ))}
    </svg>
  );
}
