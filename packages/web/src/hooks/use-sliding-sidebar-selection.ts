import {
  SIDEBAR_SELECTED_HIGHLIGHT_PSEUDO_ELEMENT,
  SIDEBAR_SELECTED_ITEM_SELECTOR,
} from "@/lib/constants/nav";
import { slideActiveIndicatorFromPreviousItem } from "@/lib/slide-active-indicator";
import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

export function useSlidingSidebarSelection<T extends HTMLElement>() {
  const containerRef = useRef<T>(null);
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const container = containerRef.current;
    const selectedItem = container?.querySelector<HTMLElement>(SIDEBAR_SELECTED_ITEM_SELECTOR);
    if (!container || !selectedItem) return;
    slideActiveIndicatorFromPreviousItem(container, selectedItem, {
      pseudoElement: SIDEBAR_SELECTED_HIGHLIGHT_PSEUDO_ELEMENT,
    });
  }, [pathname]);
  return containerRef;
}
