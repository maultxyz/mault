import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  CARD_SWIPE_ACTIVATION_PX,
  CARD_SWIPE_DISTANCE_PX,
  CARD_SWIPE_END_OF_LIST_RESISTANCE,
  CARD_SWIPE_IGNORED_TARGETS,
  CARD_SWIPE_RETURN_TRANSITION,
} from "@/lib/constants/cards";
import type {
  CardSwipeNavigationOptions,
  CardSwipePointerStart,
  CardSwipeSurfaceHandlers,
} from "@/lib/interfaces/cards";
import { useRef, type PointerEvent } from "react";

function ownsSidewaysDrag(target: Element, surface: Element): boolean {
  if (!surface.contains(target) || target.closest(CARD_SWIPE_IGNORED_TARGETS)) return true;
  for (let element: Element | null = target; element && element !== surface; element = element.parentElement) {
    if (
      element.scrollWidth > element.clientWidth &&
      ["auto", "scroll"].includes(getComputedStyle(element).overflowX)
    ) {
      return true;
    }
  }
  return false;
}

export function useCardSwipeNavigation({
  isEnabled,
  onPrevious,
  onNext,
}: CardSwipeNavigationOptions): CardSwipeSurfaceHandlers | undefined {
  const prefersReducedMotion = usePrefersReducedMotion();
  const pointerStart = useRef<CardSwipePointerStart | null>(null);
  const swallowsNextClick = useRef(false);

  const finishSwipe = (event: PointerEvent<HTMLElement>, isCancelled: boolean) => {
    const start = pointerStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    pointerStart.current = null;
    if (start.axis !== "x") return;
    event.currentTarget.style.transition = prefersReducedMotion ? "" : CARD_SWIPE_RETURN_TRANSITION;
    event.currentTarget.style.transform = "";
    const distance = event.clientX - start.x;
    if (isCancelled || Math.abs(distance) < CARD_SWIPE_DISTANCE_PX) return;
    if (distance > 0) onPrevious?.();
    else onNext?.();
  };

  if (!isEnabled) return undefined;
  return {
    onPointerDown: (event) => {
      if (!event.isPrimary) {
        pointerStart.current = null;
        event.currentTarget.style.transform = "";
        return;
      }
      swallowsNextClick.current = false;
      pointerStart.current = null;
      if (event.pointerType === "mouse") return;
      if (!(event.target instanceof Element) || ownsSidewaysDrag(event.target, event.currentTarget)) return;
      pointerStart.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, axis: null };
    },
    onPointerMove: (event) => {
      const start = pointerStart.current;
      if (!start || start.pointerId !== event.pointerId) return;
      const distanceX = event.clientX - start.x;
      const distanceY = event.clientY - start.y;
      if (start.axis === null) {
        if (Math.max(Math.abs(distanceX), Math.abs(distanceY)) < CARD_SWIPE_ACTIVATION_PX) return;
        start.axis = Math.abs(distanceX) > Math.abs(distanceY) ? "x" : "y";
        if (start.axis !== "x") return;
        swallowsNextClick.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.style.transition = "";
      }
      if (start.axis !== "x" || prefersReducedMotion) return;
      const hasNeighbour = distanceX > 0 ? !!onPrevious : !!onNext;
      const offset = hasNeighbour ? distanceX : distanceX * CARD_SWIPE_END_OF_LIST_RESISTANCE;
      event.currentTarget.style.transform = `translateX(${offset}px)`;
    },
    onPointerUp: (event) => finishSwipe(event, false),
    onPointerCancel: (event) => finishSwipe(event, true),
    onClickCapture: (event) => {
      if (!swallowsNextClick.current) return;
      swallowsNextClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
