import { useRef } from "react";
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
  TextInput,
  type HostInstance,
} from "react-native";
import { SPACING } from "@/lib/constants/theme";

export function useFocusedInputReveal() {
  const scrollViewRef = useRef<ScrollViewInstance>(null);
  const contentRef = useRef<HostInstance>(null);
  const scrollOffset = useRef(0);
  const visibleHeight = useRef(0);

  const revealFocusedInput = () => {
    const content = contentRef.current;
    if (!content) return;
    TextInput.State.currentlyFocusedInput()?.measureLayout(
      content,
      (_left, top, _width, height) => {
        const inputTop = top - SPACING.md;
        const inputBottom = top + height + SPACING.md;
        if (inputBottom > scrollOffset.current + visibleHeight.current) {
          scrollViewRef.current?.scrollTo({ y: Math.min(inputTop, inputBottom - visibleHeight.current), animated: true });
        } else if (inputTop < scrollOffset.current) {
          scrollViewRef.current?.scrollTo({ y: Math.max(0, inputTop), animated: true });
        }
      },
      () => {},
    );
  };

  return {
    scrollViewRef,
    contentRef,
    onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollOffset.current = event.nativeEvent.contentOffset.y;
    },
    onLayout: (event: LayoutChangeEvent) => {
      const previousHeight = visibleHeight.current;
      visibleHeight.current = event.nativeEvent.layout.height;
      if (visibleHeight.current < previousHeight) revealFocusedInput();
    },
  };
}
