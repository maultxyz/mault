import { useTabListKeyboard } from "@/hooks/use-tab-list-keyboard";
import { SEGMENT_THUMB_SLIDE_TIMING } from "@/lib/constants/nav";
import type { MobileSegmentedControlProps } from "@/lib/interfaces/nav";
import { cn } from "@/lib/utils";

function revealSegment(segment: HTMLButtonElement | null) {
  const track = segment?.parentElement;
  if (!segment || !track) return;
  const trackPadding = Number.parseFloat(getComputedStyle(track).paddingLeft);
  const segmentEnd = segment.offsetLeft + segment.offsetWidth;
  if (segment.offsetLeft < track.scrollLeft + trackPadding) {
    track.scrollLeft = segment.offsetLeft - trackPadding;
  } else if (segmentEnd > track.scrollLeft + track.clientWidth - trackPadding) {
    track.scrollLeft = segmentEnd - track.clientWidth + trackPadding;
  }
  slideThumbFromPreviousSegment(track, segment);
}

function slideThumbFromPreviousSegment(track: HTMLElement, segment: HTMLButtonElement) {
  const previousLeft = Number(track.dataset.thumbLeft);
  const previousWidth = Number(track.dataset.thumbWidth);
  const hadPreviousSegment = track.dataset.thumbLeft !== undefined;
  track.dataset.thumbLeft = String(segment.offsetLeft);
  track.dataset.thumbWidth = String(segment.offsetWidth);
  const thumb = segment.querySelector<HTMLElement>("[data-slot=segment-thumb]");
  if (!thumb || !hadPreviousSegment || previousLeft === segment.offsetLeft) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  thumb.animate(
    [
      {
        transform: `translateX(${previousLeft - segment.offsetLeft}px) scaleX(${previousWidth / segment.offsetWidth})`,
      },
      { transform: "none" },
    ],
    SEGMENT_THUMB_SLIDE_TIMING,
  );
}

export function MobileSegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
}: MobileSegmentedControlProps<T>) {
  const { onKeyDown, tabIndexFor } = useTabListKeyboard(
    items.map((item) => item.key),
    value,
    onChange,
  );
  return (
    <div
      role="tablist"
      aria-label={label}
      className="no-scrollbar relative flex w-full gap-1 overflow-x-auto rounded-lg bg-foreground/6 p-1 dark:bg-foreground/8"
    >
      {items.map((item, index) => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            ref={active ? revealSegment : undefined}
            tabIndex={tabIndexFor(index)}
            onKeyDown={onKeyDown}
            onClick={() => onChange(item.key)}
            className={cn(
              "relative isolate flex h-9 shrink-0 grow items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
              active
                ? "font-semibold text-primary"
                : "text-foreground/70 active:bg-foreground/6",
            )}
          >
            {active && (
              <span
                aria-hidden
                data-slot="segment-thumb"
                className="absolute inset-0 -z-10 origin-left rounded-md bg-card shadow-xs"
              />
            )}
            <span className="whitespace-nowrap">{item.label}</span>
            {!!item.badge && (
              <span className="min-w-4 rounded-sm bg-destructive-strong px-1 text-2xs leading-4 font-semibold text-white tabular-nums">
                {item.badge > 99 ? "99+" : item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
