import { useEffect, useState } from "react";
import {
  CLOSED_KEYBOARD_VIEWPORT,
  KEYBOARD_MIN_HEIGHT_PX,
  PINCH_ZOOM_MIN_SCALE,
} from "@/lib/constants/ui";
import type { KeyboardViewport } from "@/lib/interfaces/keyboard-viewport";

function readKeyboardViewport(viewport: VisualViewport): KeyboardViewport {
  const isPinchZoomed = viewport.scale >= PINCH_ZOOM_MIN_SCALE;
  const keyboardHeight = window.innerHeight - viewport.height;
  if (isPinchZoomed || keyboardHeight < KEYBOARD_MIN_HEIGHT_PX) {
    return CLOSED_KEYBOARD_VIEWPORT;
  }
  const top = Math.max(0, Math.round(viewport.offsetTop));
  const height = Math.round(viewport.height);
  return {
    isKeyboardOpen: true,
    top,
    height,
    bottomInset: Math.max(0, Math.round(window.innerHeight - top - height)),
  };
}

export function useKeyboardViewport(enabled = true): KeyboardViewport {
  const [keyboardViewport, setKeyboardViewport] = useState(
    CLOSED_KEYBOARD_VIEWPORT,
  );

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!enabled || !viewport) {
      setKeyboardViewport(CLOSED_KEYBOARD_VIEWPORT);
      return;
    }
    const update = () => {
      const next = readKeyboardViewport(viewport);
      setKeyboardViewport((current) =>
        current.isKeyboardOpen === next.isKeyboardOpen &&
        current.top === next.top &&
        current.height === next.height &&
        current.bottomInset === next.bottomInset
          ? current
          : next,
      );
    };
    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
    };
  }, [enabled]);

  return keyboardViewport;
}
