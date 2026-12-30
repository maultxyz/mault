import { Button } from "@/components/ui/button";
import { DialogDescription, DialogOverlay, DialogTitle } from "@/components/ui/dialog";
import {
  WrappedMeshBackground,
  WrappedSlideContent,
} from "@/features/cards/components/wrapped-slide-content";
import { useFeatureFlag } from "@/features/feature-flags/api/use-feature-flag";
import { useIsMobile } from "@/hooks/use-is-mobile";
import { WRAPPED_GRAIN_OVERLAY, WRAPPED_PREVIOUS_ZONE_RATIO } from "@/lib/constants/cards";
import type { WrappedStoryDialogProps } from "@/lib/interfaces/cards";
import { cn } from "@/lib/utils";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { WRAPPED_SLIDE_DURATION_MS, WRAPPED_SLIDE_MESH } from "@magic-vault/shared";
import {
  IconChevronLeft,
  IconChevronRight,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconX,
} from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type TouchEvent,
} from "react";
import { useTranslation } from "react-i18next";

export function WrappedStoryDialog({
  open,
  onOpenChange,
  slides,
  collectionName,
  outroTitle,
  outro,
  children,
}: WrappedStoryDialogProps) {
  const { t } = useTranslation("cards");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pausedByViewer, setPausedByViewer] = useState(false);
  const [pausedByKeyboardFocus, setPausedByKeyboardFocus] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const isMobile = useIsMobile();
  const isFullScreenRecapEnabled = useFeatureFlag("sessionRecapStory");
  const isFullScreen = isMobile && isFullScreenRecapEnabled;

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  const clampedIndex = Math.min(index, slides.length - 1);
  const isFirst = clampedIndex === 0;
  const isLast = clampedIndex === slides.length - 1;

  const goNext = useCallback(() => {
    setIndex((i) => Math.min(i + 1, slides.length - 1));
  }, [slides.length]);

  const goPrev = useCallback(() => {
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const skipAll = useCallback(() => {
    setIndex(slides.length - 1);
  }, [slides.length]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, goPrev, goNext]);

  function handleTouchStart(e: TouchEvent) {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }

  function handleTouchEnd(e: TouchEvent) {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dy) < 60) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }

  const pauseWhileKeyboardFocused = {
    onFocus: (event: FocusEvent<HTMLElement>) =>
      setPausedByKeyboardFocus(event.currentTarget.matches(":focus-visible")),
    onBlur: () => setPausedByKeyboardFocus(false),
  };

  useEffect(() => {
    if (!document.activeElement?.matches(":focus-visible")) {
      setPausedByKeyboardFocus(false);
    }
  }, [clampedIndex]);

  const slide = slides[clampedIndex];
  const isOutro = slide.type === "outro";
  const autoAdvance = !isLast;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          className={cn(
            isFullScreen
              ? "fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 motion-reduce:animate-none"
              : "fixed top-1/2 left-1/2 z-50 flex max-h-[85vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl shadow-popover ring-1 ring-border outline-none duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            isOutro
              ? "bg-popover text-popover-foreground"
              : "text-white",
          )}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {!isOutro && (
            <>
              <WrappedMeshBackground key={slide.key} {...WRAPPED_SLIDE_MESH[slide.type]} />
              <div
                className="pointer-events-none absolute -z-10 inset-0 opacity-[0.15] mix-blend-overlay"
                style={{ backgroundImage: WRAPPED_GRAIN_OVERLAY }}
              />
            </>
          )}
          <DialogTitle className="sr-only">
            {isOutro
              ? outroTitle
              : t("sessionWrapped.srTitle", { collectionName })}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("sessionWrapped.srDescription")}
          </DialogDescription>

          {!isOutro && (
            <div className="flex gap-1 px-4 pt-3 shrink-0">
              {slides.map((s, i) => (
                <div
                  key={s.key}
                  className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden"
                >
                  {i < clampedIndex && <div className="h-full w-full bg-white" />}
                  {i === clampedIndex && autoAdvance && (
                    <div
                      className="h-full w-full bg-white origin-left animate-[wrapped-progress_5s_linear_forwards] motion-reduce:animate-none"
                      style={{
                        animationPlayState:
                          paused || pausedByViewer || pausedByKeyboardFocus
                            ? "paused"
                            : "running",
                        animationDuration: `${WRAPPED_SLIDE_DURATION_MS}ms`,
                      }}
                      onAnimationEnd={goNext}
                    />
                  )}
                  {i === clampedIndex && !autoAdvance && (
                    <div className="h-full w-full bg-white" />
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 px-4 pt-3 shrink-0">
            <span
              className={cn(
                "text-xs font-medium truncate",
                isOutro ? "text-foreground/70" : "text-white/70",
              )}
            >
              {isOutro ? outroTitle : collectionName}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {autoAdvance && (
                <Button
                  aria-label={
                    pausedByViewer
                      ? t("sessionWrapped.play")
                      : t("sessionWrapped.pause")
                  }
                  variant="ghost"
                  size="icon"
                  onClick={() => setPausedByViewer((current) => !current)}
                  className="text-white hover:bg-white/15 hover:text-white"
                >
                  {pausedByViewer ? (
                    <IconPlayerPlayFilled />
                  ) : (
                    <IconPlayerPauseFilled />
                  )}
                </Button>
              )}
              {!isOutro && (
                <Button
                  variant="ghost"
                  onClick={skipAll}
                  {...pauseWhileKeyboardFocused}
                  className="text-white/80 hover:bg-white/15 hover:text-white"
                >
                  {t("sessionWrapped.skipAll")}
                </Button>
              )}
              <DialogPrimitive.Close
                render={
                  <Button
                    aria-label={t("common:a11y.close")}
                    variant="ghost"
                    size="icon"
                    {...pauseWhileKeyboardFocused}
                    className={
                      isOutro ? undefined : "text-white hover:bg-white/15 hover:text-white"
                    }
                  />
                }
              >
                <IconX />
                <span className="sr-only">{t("sessionSummaryDialog.close")}</span>
              </DialogPrimitive.Close>
            </div>
          </div>

          <div
            role="presentation"
            onClick={(event) => {
              if (!isFullScreen || isOutro) return;
              const bounds = event.currentTarget.getBoundingClientRect();
              if (event.clientX - bounds.left < bounds.width * WRAPPED_PREVIOUS_ZONE_RATIO) goPrev();
              else goNext();
            }}
            className={cn(
              "relative flex-1 min-h-0 overflow-y-auto",
              isOutro ? "px-4 py-3" : "flex items-center justify-center px-6 py-8",
            )}
          >
            {isOutro ? (
              outro
            ) : (
              <WrappedSlideContent
                key={slide.key}
                slide={slide}
                active={true}
                collectionName={collectionName}
              />
            )}
          </div>

          {!isFirst && !isOutro && (
            <button
              type="button"
              onClick={goPrev}
              {...pauseWhileKeyboardFocused}
              className="absolute left-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <IconChevronLeft className="size-5" />
              <span className="sr-only">{t("sessionWrapped.previous")}</span>
            </button>
          )}
          {!isLast && (
            <button
              type="button"
              onClick={goNext}
              {...pauseWhileKeyboardFocused}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex size-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <IconChevronRight className="size-5" />
              <span className="sr-only">{t("sessionWrapped.next")}</span>
            </button>
          )}
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
