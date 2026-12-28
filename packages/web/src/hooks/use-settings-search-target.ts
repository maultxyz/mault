import { SettingsSearchTargetContext } from "@/lib/settings-section-context";
import { useContext, useEffect, useRef, type ReactNode } from "react";

export function useSettingsSearchTarget<T extends HTMLElement>(heading: ReactNode) {
  const elementRef = useRef<T>(null);
  const target = useContext(SettingsSearchTargetContext);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !target?.heading || target.heading !== heading || !target.claim()) return;
    element.tabIndex = -1;
    element.scrollIntoView({ block: "start" });
    element.focus({ preventScroll: true });
  }, [target, heading]);

  return elementRef;
}
