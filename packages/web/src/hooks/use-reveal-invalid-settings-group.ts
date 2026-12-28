import { useEffect, type RefObject } from "react";

export function useRevealInvalidSettingsGroup(
  containerRef: RefObject<HTMLElement | null>,
  onReveal: (groupId: string) => void,
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new MutationObserver((mutations) => {
      for (const { target } of mutations) {
        if (!(target instanceof HTMLElement) || target.getAttribute("aria-invalid") !== "true") continue;
        const hiddenGroup = target.closest<HTMLElement>("[role=tabpanel][hidden]");
        if (hiddenGroup) {
          onReveal(hiddenGroup.id);
          return;
        }
      }
    });
    observer.observe(container, { attributes: true, attributeFilter: ["aria-invalid"], subtree: true });
    return () => observer.disconnect();
  }, [containerRef, onReveal]);
}
