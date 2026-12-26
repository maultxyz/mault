import {
  GUIDE_ANCHOR_HIGHLIGHT_CLASSES,
  GUIDE_ANCHOR_HIGHLIGHT_MS,
  GUIDE_ANCHOR_SCROLL_MAX_FRAMES,
} from "@/lib/constants/guide";
import { prefersReducedMotion } from "@/lib/motion";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function useScrollToHash({ highlightTarget = true, isReady = true } = {}) {
  const { hash } = useLocation();

  useEffect(() => {
    if (!isReady) return;
    const id = decodeURIComponent(hash.slice(1));
    if (!id) return;

    let frame = 0;
    let attempts = 0;
    let highlighted: HTMLElement | null = null;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const tryScroll = () => {
      const el = document.getElementById(id);
      if (!el) {
        if (attempts++ < GUIDE_ANCHOR_SCROLL_MAX_FRAMES) {
          frame = requestAnimationFrame(tryScroll);
        }
        return;
      }
      el.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
      if (!highlightTarget) return;
      highlighted = el;
      el.classList.add(...GUIDE_ANCHOR_HIGHLIGHT_CLASSES);
      timeout = setTimeout(() => {
        el.classList.remove(...GUIDE_ANCHOR_HIGHLIGHT_CLASSES);
      }, GUIDE_ANCHOR_HIGHLIGHT_MS);
    };

    frame = requestAnimationFrame(tryScroll);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      highlighted?.classList.remove(...GUIDE_ANCHOR_HIGHLIGHT_CLASSES);
    };
  }, [hash, highlightTarget, isReady]);
}
