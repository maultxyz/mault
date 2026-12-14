import {
  SAVE_BAR_CLEARANCE_GAP_PX,
  SAVE_BAR_CLEARANCE_PROPERTY,
  SAVE_BAR_SCROLL_CONTAINER_MIN_VIEWPORT_SHARE,
  SAVE_BAR_SCROLL_CONTAINER_SELECTOR,
} from "@/lib/constants/nav";
import { useLayoutEffect, type RefObject } from "react";

function saveBarTopWithoutTransform(saveBar: HTMLElement) {
  const bottomOffset = parseFloat(getComputedStyle(saveBar).bottom) || 0;
  return window.innerHeight - bottomOffset - saveBar.offsetHeight;
}

function isScrollableVertically(element: HTMLElement) {
  const { overflowY } = getComputedStyle(element);
  return overflowY === "auto" || overflowY === "scroll";
}

export function useSaveBarClearance(
  saveBarRef: RefObject<HTMLElement | null>,
  isShown: boolean,
) {
  useLayoutEffect(() => {
    const saveBar = saveBarRef.current;
    if (!isShown || !saveBar) return;
    let clearedContainers: HTMLElement[] = [];

    const releaseContainers = () => {
      for (const container of clearedContainers) {
        delete container.dataset.saveBarClearance;
        container.style.removeProperty(SAVE_BAR_CLEARANCE_PROPERTY);
      }
      clearedContainers = [];
    };

    const reserveSpaceBelowContent = () => {
      releaseContainers();
      const saveBarTop = saveBarTopWithoutTransform(saveBar);
      const saveBarRect = saveBar.getBoundingClientRect();
      const minContainerHeight =
        window.innerHeight * SAVE_BAR_SCROLL_CONTAINER_MIN_VIEWPORT_SHARE;
      for (const container of document.querySelectorAll<HTMLElement>(
        SAVE_BAR_SCROLL_CONTAINER_SELECTOR,
      )) {
        const rect = container.getBoundingClientRect();
        const overlap = rect.bottom - saveBarTop;
        const isBesideSaveBar =
          rect.right <= saveBarRect.left || rect.left >= saveBarRect.right;
        if (
          overlap <= 0 ||
          isBesideSaveBar ||
          rect.height < minContainerHeight ||
          !isScrollableVertically(container)
        ) {
          continue;
        }
        container.dataset.saveBarClearance = "";
        container.style.setProperty(
          SAVE_BAR_CLEARANCE_PROPERTY,
          `${Math.ceil(overlap + SAVE_BAR_CLEARANCE_GAP_PX)}px`,
        );
        clearedContainers.push(container);
      }
      const focusedElement = document.activeElement;
      if (
        focusedElement instanceof HTMLElement &&
        focusedElement !== document.body &&
        !saveBar.contains(focusedElement) &&
        focusedElement.getBoundingClientRect().bottom > saveBarTop
      ) {
        focusedElement.scrollIntoView({ block: "nearest" });
      }
    };

    reserveSpaceBelowContent();
    window.addEventListener("resize", reserveSpaceBelowContent);
    return () => {
      window.removeEventListener("resize", reserveSpaceBelowContent);
      releaseContainers();
    };
  }, [isShown, saveBarRef]);
}
