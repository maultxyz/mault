import { FOCUSABLE_CHILD_SELECTOR } from "@/lib/constants/keyboard-scrollable";

export function keyboardScrollable(element: HTMLElement | null) {
  if (!element || typeof ResizeObserver === "undefined") return;
  const update = () => {
    const isScrollable =
      element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight;
    if (isScrollable && !element.querySelector(FOCUSABLE_CHILD_SELECTOR)) element.tabIndex = 0;
    else element.removeAttribute("tabindex");
  };
  const resizeObserver = new ResizeObserver(update);
  resizeObserver.observe(element);
  for (const child of element.children) resizeObserver.observe(child);
  return () => resizeObserver.disconnect();
}
