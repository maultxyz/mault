import type { FullScreenOverlayOptions } from "@/lib/interfaces/guide";
import { useEffect, useRef } from "react";

function setOutsideInert(container: HTMLElement): HTMLElement[] {
  const madeInert: HTMLElement[] = [];
  let node: HTMLElement | null = container;
  while (node && node !== document.body && node.parentElement) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (sibling === node || !(sibling instanceof HTMLElement)) continue;
      if (sibling.inert) continue;
      sibling.inert = true;
      madeInert.push(sibling);
    }
    node = node.parentElement;
  }
  return madeInert;
}

export function requestDocumentFullScreen() {
  if (!document.fullscreenEnabled || document.fullscreenElement) return;
  document.documentElement.requestFullscreen().catch(() => {});
}

export function useFullScreenOverlay({
  containerRef,
  isOpen,
  onClose,
}: FullScreenOverlayOptions) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const container = containerRef.current;
    if (!isOpen || !container) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const scrollY = window.scrollY;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    const madeInert = setOutsideInert(container);
    container.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (!(event.target instanceof Node) || !container.contains(event.target))
        return;
      event.preventDefault();
      onCloseRef.current();
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      for (const element of madeInert) element.inert = false;
      root.style.overflow = previousOverflow;
      if (document.fullscreenElement === root)
        document.exitFullscreen().catch(() => {});
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: "instant" });
        previouslyFocused?.focus({ preventScroll: true });
      });
    };
  }, [containerRef, isOpen]);
}
