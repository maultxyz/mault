import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  SWIPE_TO_DISMISS_ACTIVATION_PX,
  SWIPE_TO_DISMISS_DISTANCE_PX,
} from "@/lib/constants/scanner";
import type { SwipeToDismissPointerStart, SwipeToDismissState } from "@/lib/interfaces/scanner";
import { useRef, useState, type PointerEvent } from "react";

export function useSwipeToDismiss(onDismiss: () => void): SwipeToDismissState {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const pointerStart = useRef<SwipeToDismissPointerStart | null>(null);
  const hasSwipedSincePointerDown = useRef(false);

  const finishSwipe = (event: PointerEvent<HTMLElement>, isCancelled: boolean) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start || start.pointerId !== event.pointerId || start.axis !== "x") return;
    setIsDragging(false);
    const distance = event.clientX - start.x;
    if (isCancelled || Math.abs(distance) < SWIPE_TO_DISMISS_DISTANCE_PX) {
      setOffset(0);
      return;
    }
    if (prefersReducedMotion) {
      onDismiss();
      return;
    }
    setIsLeaving(true);
    setOffset(Math.sign(distance) * window.innerWidth);
  };

  return {
    offset,
    isDragging,
    surfaceHandlers: {
      onPointerDown: (event) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        hasSwipedSincePointerDown.current = false;
        pointerStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, axis: null };
      },
      onPointerMove: (event) => {
        const start = pointerStart.current;
        if (!start || start.pointerId !== event.pointerId) return;
        const distanceX = event.clientX - start.x;
        const distanceY = event.clientY - start.y;
        if (start.axis === null) {
          if (Math.max(Math.abs(distanceX), Math.abs(distanceY)) < SWIPE_TO_DISMISS_ACTIVATION_PX) return;
          start.axis = Math.abs(distanceX) > Math.abs(distanceY) ? "x" : "y";
          if (start.axis !== "x") return;
          hasSwipedSincePointerDown.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          setIsDragging(true);
        }
        if (start.axis === "x") setOffset(distanceX);
      },
      onPointerUp: (event) => finishSwipe(event, false),
      onPointerCancel: (event) => finishSwipe(event, true),
      onClickCapture: (event) => {
        if (!hasSwipedSincePointerDown.current) return;
        event.preventDefault();
        event.stopPropagation();
      },
    },
    onTransitionEnd: () => {
      if (isLeaving) onDismiss();
    },
  };
}
