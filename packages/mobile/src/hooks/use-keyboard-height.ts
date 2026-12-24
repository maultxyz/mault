import { useEffect, useState } from "react";
import { Dimensions, Keyboard, Platform } from "react-native";

export function useKeyboardHeight(): number {
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  useEffect(() => {
    const isIos = Platform.OS === "ios";
    const subscriptions = [
      Keyboard.addListener(isIos ? "keyboardWillShow" : "keyboardDidShow", ({ endCoordinates }) => {
        const isFrameReported = !isIos || endCoordinates.screenY > 0;
        const coveredHeight = isIos
          ? Dimensions.get("window").height - endCoordinates.screenY
          : endCoordinates.height;
        setKeyboardHeight(isFrameReported ? Math.max(0, coveredHeight) : endCoordinates.height);
      }),
      Keyboard.addListener(isIos ? "keyboardWillHide" : "keyboardDidHide", () => setKeyboardHeight(0)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);
  return keyboardHeight;
}
