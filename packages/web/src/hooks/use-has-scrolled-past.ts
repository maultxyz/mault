import { useEffect, useState } from "react";

export function useHasScrolledPast(elementId: string, topOffsetPx: number): boolean {
  const [hasScrolledPast, setHasScrolledPast] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = document.getElementById(elementId);
      setHasScrolledPast(!!element && element.getBoundingClientRect().bottom <= topOffsetPx);
    };
    const scheduleUpdate = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [elementId, topOffsetPx]);

  return hasScrolledPast;
}
