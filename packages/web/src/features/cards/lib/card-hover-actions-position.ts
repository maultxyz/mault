import { CARD_HOVER_ACTIONS_VIEWPORT_MARGIN_PX } from "@/lib/constants/card-hover-actions";
import type {
  CardHoverActionsPlacement,
  CardHoverActionsPlacementInput,
} from "@/lib/interfaces/cards";

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

export function cardHoverActionsPlacement({
  anchor,
  toolbar,
  viewport,
}: CardHoverActionsPlacementInput): CardHoverActionsPlacement {
  const margin = CARD_HOVER_ACTIONS_VIEWPORT_MARGIN_PX;
  return {
    top: clamp(
      anchor.bottom - toolbar.height / 2,
      margin,
      viewport.height - toolbar.height - margin,
    ),
    left: clamp(
      (anchor.left + anchor.right) / 2 - toolbar.width / 2,
      margin,
      viewport.width - toolbar.width - margin,
    ),
  };
}
