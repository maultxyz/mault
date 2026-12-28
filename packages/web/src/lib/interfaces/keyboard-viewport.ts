import type { CSSProperties } from "react";

export interface KeyboardViewport {
  isKeyboardOpen: boolean;
  top: number;
  height: number;
  bottomInset: number;
}

export interface KeyboardAwareOverlay {
  isKeyboardOpen: boolean;
  keyboardStyle: CSSProperties | undefined;
}
