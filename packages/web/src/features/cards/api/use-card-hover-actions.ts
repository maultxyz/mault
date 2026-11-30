import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CARD_HOVER_ACTIONS_HIDE_DELAY_MS } from "@/lib/constants/card-hover-actions";

export function useCardHoverActions() {
  const anchorRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<number | undefined>(undefined);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => () => window.clearTimeout(hideTimerRef.current), []);

  const show = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    window.clearTimeout(hideTimerRef.current);
    setIsHovered(true);
  };
  const hideSoon = () => {
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(
      () => setIsHovered(false),
      CARD_HOVER_ACTIONS_HIDE_DELAY_MS,
    );
  };

  return { anchorRef, isHovered, show, hideSoon };
}
