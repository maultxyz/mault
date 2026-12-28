import { ACTIVE_INDICATOR_SLIDE_TIMING } from "@/lib/constants/nav";
import type {
  ActiveIndicatorRect,
  ActiveIndicatorSlide,
  ActiveIndicatorTarget,
  ActiveIndicatorTracking,
} from "@/lib/interfaces/nav";

const trackedIndicators = new WeakMap<HTMLElement, ActiveIndicatorTracking>();

function interpolate(from: number, to: number, progress: number) {
  return from + (to - from) * progress;
}

function rectWithinContainer(container: HTMLElement, item: HTMLElement): ActiveIndicatorRect {
  const containerRect = container.getBoundingClientRect();
  const itemRect = item.getBoundingClientRect();
  return {
    left: itemRect.left - containerRect.left + container.scrollLeft,
    top: itemRect.top - containerRect.top + container.scrollTop,
    width: itemRect.width,
    height: itemRect.height,
  };
}

function positionOnScreen(slide: ActiveIndicatorSlide | null, resting: ActiveIndicatorRect) {
  const progress = slide?.animation.effect?.getComputedTiming().progress;
  if (!slide || slide.animation.playState !== "running" || progress == null) return resting;
  return {
    left: interpolate(slide.from.left, slide.to.left, progress),
    top: interpolate(slide.from.top, slide.to.top, progress),
    width: interpolate(slide.from.width, slide.to.width, progress),
    height: interpolate(slide.from.height, slide.to.height, progress),
  };
}

export function slideActiveIndicatorFromPreviousItem(
  container: HTMLElement,
  activeItem: HTMLElement,
  target: ActiveIndicatorTarget,
) {
  const tracked = trackedIndicators.get(container);
  const to = rectWithinContainer(container, activeItem);
  const from = tracked
    ? positionOnScreen(
        tracked.slide,
        tracked.item.isConnected ? rectWithinContainer(container, tracked.item) : tracked.rest,
      )
    : null;
  tracked?.slide?.animation.cancel();
  trackedIndicators.set(container, { item: activeItem, rest: to, slide: null });
  if (!tracked || !from || tracked.item === activeItem || !to.width || !to.height) return;
  if (from.left === to.left && from.top === to.top && from.width === to.width) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const indicator =
    "selector" in target ? activeItem.querySelector<HTMLElement>(target.selector) : activeItem;
  if (!indicator) return;
  const animation = indicator.animate(
    [
      {
        transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
      },
      { transform: "none" },
    ],
    {
      ...ACTIVE_INDICATOR_SLIDE_TIMING,
      pseudoElement: "pseudoElement" in target ? target.pseudoElement : undefined,
    },
  );
  trackedIndicators.set(container, { item: activeItem, rest: to, slide: { animation, from, to } });
}
