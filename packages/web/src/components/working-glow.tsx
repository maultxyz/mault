import type { WorkingGlowBox, WorkingGlowProps } from "@/lib/interfaces/working-glow";
import { cn } from "@/lib/utils";
import { useLayoutEffect, useRef, useState } from "react";

function scrollContainerOf(element: HTMLElement): HTMLElement | null {
  let parent = element.parentElement;
  while (parent) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
    parent = parent.parentElement;
  }
  return null;
}

function visibleBoxOf(
  scrollContainer: HTMLElement,
  anchor: HTMLElement,
  coversScrollArea: boolean,
): WorkingGlowBox {
  const containerRect = scrollContainer.getBoundingClientRect();
  const anchorRect = anchor.getBoundingClientRect();
  const distanceFromTop = anchorRect.top - containerRect.top;
  const bottomPadding = coversScrollArea
    ? 0
    : parseFloat(getComputedStyle(scrollContainer).paddingBottom) || 0;
  const hiddenAbove = coversScrollArea ? 0 : Math.max(0, distanceFromTop);
  return {
    top: coversScrollArea ? -distanceFromTop : 0,
    left: containerRect.left + scrollContainer.clientLeft - anchorRect.left,
    width: scrollContainer.clientWidth,
    height: Math.max(0, scrollContainer.clientHeight - hiddenAbove - bottomPadding),
  };
}

export function WorkingGlow({
  isActive,
  coversScrollArea = false,
  className,
}: WorkingGlowProps) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<WorkingGlowBox | null>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!isActive || !anchor) return;
    const scrollContainer = scrollContainerOf(anchor);
    if (!scrollContainer) return;
    const measure = () =>
      setBox(visibleBoxOf(scrollContainer, anchor, coversScrollArea));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scrollContainer);
    scrollContainer.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      scrollContainer.removeEventListener("scroll", measure);
    };
  }, [isActive, coversScrollArea]);

  return (
    <div
      ref={anchorRef}
      aria-hidden
      className={cn("pointer-events-none sticky top-0 z-20 h-0 shrink-0", className)}
    >
      {box && (
        <div
          data-slot="working-glow"
          data-active={isActive}
          style={box}
          className={cn(
            "working-glow absolute transition-opacity duration-700 motion-reduce:transition-none",
            isActive ? "opacity-100 starting:opacity-0" : "opacity-0",
          )}
        >
          <div className="working-glow-colors" />
        </div>
      )}
    </div>
  );
}
