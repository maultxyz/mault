import { useHeaderHeight } from "expo-router/react-navigation";
import { KeyboardAvoidingView, Platform } from "react-native";
import type { KeyboardAvoidingScreenProps } from "@/lib/interfaces/ui";

export function KeyboardAvoidingScreen({ children, backgroundColor }: KeyboardAvoidingScreenProps) {
  const headerHeight = useHeaderHeight();
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={headerHeight}
    >
      {children}
    </KeyboardAvoidingView>
  );
}
