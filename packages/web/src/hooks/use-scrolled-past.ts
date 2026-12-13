import { useEffect, useState } from "react";

export function useScrolledPast(element: Element | null, scrollContainer: Element | null): boolean {
  const [isScrolledPast, setIsScrolledPast] = useState(false);

  useEffect(() => {
    if (!element || !scrollContainer) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const rootTop = entry.rootBounds?.top ?? scrollContainer.getBoundingClientRect().top;
        setIsScrolledPast(!entry.isIntersecting && entry.boundingClientRect.bottom <= rootTop);
      },
      { root: scrollContainer },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, scrollContainer]);

  return !!element && !!scrollContainer && isScrolledPast;
}
