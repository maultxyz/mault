import { KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { SCROLL_EVENT_THROTTLE_MS } from "@/lib/constants/ui";
import type { PinnedActionsLayoutProps } from "@/lib/interfaces/ui";

export function PinnedActionsLayout({
  children,
  actions,
  actionsDirection = "column",
  onScrollOffsetChange,
}: PinnedActionsLayoutProps) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={onScrollOffsetChange ? SCROLL_EVENT_THROTTLE_MS : undefined}
        onScroll={onScrollOffsetChange ? (event) => onScrollOffsetChange(event.nativeEvent.contentOffset.y) : undefined}
        contentContainerStyle={{ padding: SCREEN_GUTTER, gap: SPACING.xl }}
      >
        {children}
      </ScrollView>
      {actions ? <BottomActionBar direction={actionsDirection}>{actions}</BottomActionBar> : null}
    </KeyboardAvoidingView>
  );
}
