import { KeyboardAvoidingView, Platform } from "react-native";
import { BottomActionBar } from "@/components/ui/bottom-action-bar";
import { InputRevealingScrollView } from "@/components/ui/input-revealing-scroll-view";
import { SCREEN_GUTTER, SPACING } from "@/lib/constants/theme";
import { useReadableContentStyle } from "@/hooks/use-readable-content-style";
import type { PinnedActionsLayoutProps } from "@/lib/interfaces/ui";

export function PinnedActionsLayout({
  children,
  actions,
  actionsDirection = "column",
  onScrollOffsetChange,
}: PinnedActionsLayoutProps) {
  const readableContentStyle = useReadableContentStyle();
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <InputRevealingScrollView
        style={{ flex: 1 }}
        onScroll={onScrollOffsetChange ? (event) => onScrollOffsetChange(event.nativeEvent.contentOffset.y) : undefined}
        contentContainerStyle={[{ padding: SCREEN_GUTTER, gap: SPACING.xl }, readableContentStyle]}
      >
        {children}
      </InputRevealingScrollView>
      {actions ? <BottomActionBar direction={actionsDirection}>{actions}</BottomActionBar> : null}
    </KeyboardAvoidingView>
  );
}
