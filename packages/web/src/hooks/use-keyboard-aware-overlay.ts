import { useEffect, type CSSProperties } from "react";
import { useKeyboardViewport } from "@/hooks/use-keyboard-viewport";
import { KEYBOARD_AWARE_OVERLAY_SELECTOR } from "@/lib/constants/ui";
import type { KeyboardAwareOverlay } from "@/lib/interfaces/keyboard-viewport";

export function useKeyboardAwareOverlay(): KeyboardAwareOverlay {
  const { isKeyboardOpen, top, height, bottomInset } = useKeyboardViewport();

  useEffect(() => {
    if (!isKeyboardOpen) return;
    const focusedElement = document.activeElement;
    if (focusedElement?.closest(KEYBOARD_AWARE_OVERLAY_SELECTOR)) {
      focusedElement.scrollIntoView({ block: "nearest" });
    }
  }, [isKeyboardOpen, height]);

  return {
    isKeyboardOpen,
    keyboardStyle: isKeyboardOpen
      ? ({
          "--keyboard-viewport-top": `${top}px`,
          "--keyboard-viewport-height": `${height}px`,
          "--keyboard-inset": `${bottomInset}px`,
        } as CSSProperties)
      : undefined,
  };
}
