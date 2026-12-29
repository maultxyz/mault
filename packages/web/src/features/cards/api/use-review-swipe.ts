import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import {
  CARD_SWIPE_ACTIVATION_PX,
  CARD_SWIPE_RETURN_TRANSITION,
  REVIEW_SWIPE_DISTANCE_PX,
  REVIEW_SWIPE_LEAVE_MS,
  REVIEW_SWIPE_MAX_TILT_DEGREES,
} from "@/lib/constants/cards";
import type {
  CardSwipePointerStart,
  ReviewSwipeDirection,
  ReviewSwipeOptions,
  ReviewSwipeState,
} from "@/lib/interfaces/cards";
import { useCallback, useEffect, useRef, type PointerEvent } from "react";

function swipeTransform(offset: number): string {
  return `translateX(${offset}px) rotate(${(offset / window.innerWidth) * REVIEW_SWIPE_MAX_TILT_DEGREES}deg)`;
}

function showSwipeOffset(surface: HTMLElement, offset: number, movesCard: boolean) {
  surface.style.transform = movesCard && offset !== 0 ? swipeTransform(offset) : "";
  surface.style.setProperty("--swipe-approve", String(Math.min(1, Math.max(0, offset / REVIEW_SWIPE_DISTANCE_PX))));
  surface.style.setProperty("--swipe-fix", String(Math.min(1, Math.max(0, -offset / REVIEW_SWIPE_DISTANCE_PX))));
}

export function useReviewSwipe({ isEnabled, exitDirection, onSwipe }: ReviewSwipeOptions): ReviewSwipeState {
  const prefersReducedMotion = usePrefersReducedMotion();
  const surfaceRef = useRef<HTMLDivElement>(null);
  const pointerStart = useRef<CardSwipePointerStart | null>(null);
  const swallowsNextClick = useRef(false);
  const isLeaving = useRef(false);
  const onSwipeRef = useRef(onSwipe);
  useEffect(() => {
    onSwipeRef.current = onSwipe;
  }, [onSwipe]);

  const leave = useCallback(
    (direction: ReviewSwipeDirection) => {
      const surface = surfaceRef.current;
      if (!surface || isLeaving.current) return;
      isLeaving.current = true;
      if (prefersReducedMotion) {
        onSwipeRef.current(direction);
        return;
      }
      const target = (direction === "approve" ? 1.5 : -1.5) * window.innerWidth;
      const animation = surface.animate(
        [{ transform: surface.style.transform || swipeTransform(0) }, { transform: swipeTransform(target) }],
        { duration: REVIEW_SWIPE_LEAVE_MS, easing: "ease-in", fill: "forwards" },
      );
      animation.onfinish = () => onSwipeRef.current(direction);
    },
    [prefersReducedMotion],
  );

  useEffect(() => {
    if (exitDirection) leave(exitDirection);
  }, [exitDirection, leave]);

  const finishSwipe = (event: PointerEvent<HTMLElement>, isCancelled: boolean) => {
    const start = pointerStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    pointerStart.current = null;
    if (start.axis !== "x") return;
    const distance = event.clientX - start.x;
    if (!isCancelled && Math.abs(distance) >= REVIEW_SWIPE_DISTANCE_PX) {
      leave(distance > 0 ? "approve" : "fix");
      return;
    }
    event.currentTarget.style.transition = prefersReducedMotion ? "" : CARD_SWIPE_RETURN_TRANSITION;
    showSwipeOffset(event.currentTarget, 0, !prefersReducedMotion);
  };

  return {
    surfaceRef,
    surfaceHandlers: {
      onDragStart: (event) => event.preventDefault(),
      onPointerDown: (event) => {
        swallowsNextClick.current = false;
        if (!isEnabled || isLeaving.current || !event.isPrimary || event.button !== 0) return;
        if (!(event.target instanceof Node) || !event.currentTarget.contains(event.target)) return;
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
        if (start.axis === "x") showSwipeOffset(event.currentTarget, distanceX, !prefersReducedMotion);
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
