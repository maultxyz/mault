import { MOBILE_SWIPE_ACTIVATION_PX } from "@/lib/constants/nav";
import type { SwipeRowRevealPointerStart, SwipeRowRevealState } from "@/lib/interfaces/nav";
import { useRef, useState, type PointerEvent } from "react";

export function useSwipeRowReveal(actionsWidthPx: number): SwipeRowRevealState {
  const [isOpen, setIsOpen] = useState(false);
  const [dragOffset, setDragOffset] = useState<number | null>(null);
  const pointerStart = useRef<SwipeRowRevealPointerStart | null>(null);
  const swallowsNextClick = useRef(false);
  const restingOffset = isOpen ? -actionsWidthPx : 0;

  const clampOffset = (offset: number) => Math.min(0, Math.max(-actionsWidthPx, offset));

  const finishSwipe = (event: PointerEvent<HTMLElement>, isCancelled: boolean) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start || start.pointerId !== event.pointerId) return;
    if (start.axis !== "x") {
      if (start.axis === null && start.startOffset !== 0 && !isCancelled) setIsOpen(false);
      return;
    }
    const finalOffset = clampOffset(start.startOffset + event.clientX - start.x);
    setDragOffset(null);
    setIsOpen(!isCancelled && finalOffset < -actionsWidthPx / 2);
  };

  return {
    offset: dragOffset ?? restingOffset,
    isOpen,
    isDragging: dragOffset !== null,
    close: () => setIsOpen(false),
    surfaceHandlers: {
      onPointerDown: (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        swallowsNextClick.current = isOpen;
        pointerStart.current = {
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          startOffset: restingOffset,
          axis: null,
        };
      },
      onPointerMove: (event) => {
        const start = pointerStart.current;
        if (!start || start.pointerId !== event.pointerId) return;
        const distanceX = event.clientX - start.x;
        const distanceY = event.clientY - start.y;
        if (start.axis === null) {
          if (Math.max(Math.abs(distanceX), Math.abs(distanceY)) < MOBILE_SWIPE_ACTIVATION_PX) return;
          start.axis = Math.abs(distanceX) > Math.abs(distanceY) ? "x" : "y";
          if (start.axis !== "x") return;
          swallowsNextClick.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (start.axis === "x") setDragOffset(clampOffset(start.startOffset + distanceX));
      },
      onPointerUp: (event) => finishSwipe(event, false),
      onPointerCancel: (event) => finishSwipe(event, true),
      onClickCapture: (event) => {
        if (!swallowsNextClick.current) return;
        swallowsNextClick.current = false;
        event.preventDefault();
        event.stopPropagation();
      },
    },
  };
}
