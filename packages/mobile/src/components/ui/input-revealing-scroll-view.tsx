import { ScrollView, type ScrollViewProps } from "react-native";
import { useFocusedInputReveal } from "@/hooks/use-focused-input-reveal";
import { SCROLL_EVENT_THROTTLE_MS } from "@/lib/constants/ui";

export function InputRevealingScrollView({ onScroll, onLayout, ...props }: ScrollViewProps) {
  const reveal = useFocusedInputReveal();
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      {...props}
      ref={reveal.scrollViewRef}
      innerViewRef={reveal.contentRef}
      scrollEventThrottle={SCROLL_EVENT_THROTTLE_MS}
      onScroll={(event) => {
        reveal.onScroll(event);
        onScroll?.(event);
      }}
      onLayout={(event) => {
        reveal.onLayout(event);
        onLayout?.(event);
      }}
    />
  );
}
